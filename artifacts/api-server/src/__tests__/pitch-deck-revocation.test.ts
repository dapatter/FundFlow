/**
 * Tests confirming that revoking an investor's access during an active session
 * immediately redirects them away from the deck.
 *
 * This file covers three layers of the revocation flow:
 *
 *  1. handleVerifyToken — response shape contract
 *     The client in PitchDeck.tsx reads `data.valid` and `data.expired` to
 *     choose between /?linkExpired=1 and /?accessRevoked=1.  Any rename of
 *     these fields would silently break the redirect without a test catching it.
 *
 *  2. handlePitchDeckEvents — 403 on a revoked token
 *     When the SSE connection drops (network blip, server restart) the client's
 *     onerror handler re-calls verify.  The events endpoint must reject revoked
 *     tokens with 403 so that path fires correctly.
 *
 *  3. handleRevokePitchDeck + live SSE stream
 *     The primary mid-session redirect path: the admin calls revoke, the server
 *     pushes `event: revoked` to all connected clients, and the client's
 *     `es.addEventListener("revoked", …)` redirects to /?accessRevoked=1
 *     without any polling delay.
 *
 * All tests use the REAL production handlers from pitch-deck-handlers.ts.
 * Only the storage layer is mocked.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import express from "express";
import request from "supertest";
import http from "http";

// ---------------------------------------------------------------------------
// Mock the storage module BEFORE importing the handlers.
// ---------------------------------------------------------------------------

const mockStorage = vi.hoisted(() => ({
  getPitchDeckRequestByToken: vi.fn(),
  getPitchDeckRequestById: vi.fn(),
  updatePitchDeckRequest: vi.fn(),
  createPitchDeckView: vi.fn(),
  getSlideBreakdown: vi.fn(),
}));

vi.mock("../storage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../storage")>();
  return { ...actual, storage: mockStorage };
});

vi.mock("@workspace/db", () => ({
  pitchDeckViews: { token: "token", slideIndex: "slide_index" },
  pitchDeckRequests: { accessToken: "access_token", id: "id", status: "status" },
  users: {},
  investorEnquiries: {},
  shareEvents: {},
  settings: {},
  emailCampaigns: {},
  contacts: {},
  emailSends: {},
  senderAddresses: {},
  oauthConnections: {},
  contactLists: {},
  contactListMembers: {},
  audiences: {},
  contactAudiences: {},
  workflows: {},
  workflowSteps: {},
  workflowExecutions: {},
  workflowStepExecutions: {},
  adminLoginLogs: {},
  socialMediaAccounts: {},
  socialMediaPosts: {},
  socialMediaSchedules: {},
  analyticsCache: {},
  insertInvestorEnquirySchema: { safeParse: vi.fn() },
  insertShareEventSchema: { safeParse: vi.fn() },
  insertEmailCampaignSchema: { safeParse: vi.fn() },
  insertContactSchema: { safeParse: vi.fn() },
  insertEmailSendSchema: { safeParse: vi.fn() },
}));

vi.mock("../db", () => ({ db: {} }));

import {
  handleVerifyToken,
  createPitchDeckSSEHandlers,
} from "../routes/pitch-deck-handlers";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildVerifyApp() {
  const app = express();
  app.use(express.json());
  app.use((req: any, _res: any, next: any) => {
    req.log = { error: vi.fn(), info: vi.fn() };
    next();
  });
  app.get("/api/pitch-deck/verify", handleVerifyToken);
  return app;
}

function buildSSEApp() {
  const { handlePitchDeckEvents, handleRevokePitchDeck } =
    createPitchDeckSSEHandlers();

  const app = express();
  app.use(express.json());
  app.use((req: any, _res: any, next: any) => {
    req.log = { error: vi.fn(), info: vi.fn() };
    next();
  });

  app.get("/api/pitch-deck/events", handlePitchDeckEvents);

  // Admin-only revoke — tests use this without a real session check to keep
  // the test focused on revocation behaviour, not auth middleware.
  app.post("/api/pitch-deck/revoke/:id", handleRevokePitchDeck);

  return app;
}

// ---------------------------------------------------------------------------
// Part 1 — handleVerifyToken response shape
// ---------------------------------------------------------------------------

describe("handleVerifyToken — response shape contract", () => {
  let app: ReturnType<typeof buildVerifyApp>;

  beforeEach(() => {
    vi.resetAllMocks();
    app = buildVerifyApp();
  });

  it("returns { valid: true } for an approved, non-expired token", async () => {
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "approved",
      name: "Alice",
      accessToken: "good-token",
      tokenExpiresAt: new Date(Date.now() + 86_400_000), // expires tomorrow
    });

    const res = await request(app).get(
      "/api/pitch-deck/verify?token=good-token",
    );

    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(true);
    expect(res.body.name).toBe("Alice");
    expect(res.body.expired).toBeUndefined();
  });

  it("returns { valid: false } (no expired flag) for a revoked token → client redirects to /?accessRevoked=1", async () => {
    // After revocation the DB row has status: "revoked" and no access token.
    // The verify endpoint must return { valid: false } WITHOUT an `expired: true`
    // flag — that combination is what drives the /?accessRevoked=1 redirect in
    // PitchDeck.tsx:
    //   setLocation(data.expired ? "/?linkExpired=1" : "/?accessRevoked=1")
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "revoked",
      accessToken: null,
    });

    const res = await request(app).get(
      "/api/pitch-deck/verify?token=revoked-token",
    );

    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(false);
    // Must NOT carry `expired: true` — that would send the investor to the
    // wrong page (/?linkExpired=1 instead of /?accessRevoked=1).
    expect(res.body.expired).toBeFalsy();
  });

  it("returns { valid: false } for an unknown token", async () => {
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue(undefined);

    const res = await request(app).get(
      "/api/pitch-deck/verify?token=unknown",
    );

    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(false);
    expect(res.body.expired).toBeFalsy();
  });

  it("returns { valid: false, expired: true } for a token past its expiry date", async () => {
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "approved",
      name: "Bob",
      accessToken: "old-token",
      tokenExpiresAt: new Date(Date.now() - 1_000), // 1 second in the past
    });

    const res = await request(app).get(
      "/api/pitch-deck/verify?token=old-token",
    );

    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(false);
    expect(res.body.expired).toBe(true);
  });

  it("returns { valid: false } when no token is supplied", async () => {
    const res = await request(app).get("/api/pitch-deck/verify");
    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Part 2 — handlePitchDeckEvents 403 for revoked/unknown tokens
// ---------------------------------------------------------------------------

describe("handlePitchDeckEvents — 403 gates the SSE error-recovery path", () => {
  let app: ReturnType<typeof buildSSEApp>;

  beforeEach(() => {
    vi.resetAllMocks();
    app = buildSSEApp();
  });

  it("returns 403 for a revoked token → EventSource.onerror fires and re-verifies", async () => {
    // When the investor's token is revoked, the SSE endpoint returns 403.
    // The client's onerror handler then calls /verify, sees valid: false,
    // and redirects to /?accessRevoked=1.
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "revoked",
      accessToken: null,
    });

    const res = await request(app).get(
      "/api/pitch-deck/events?token=revoked-token",
    );

    expect(res.status).toBe(403);
  });

  it("returns 403 for an unknown token", async () => {
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue(undefined);

    const res = await request(app).get(
      "/api/pitch-deck/events?token=ghost",
    );

    expect(res.status).toBe(403);
  });

  it("returns 400 when no token is provided", async () => {
    const res = await request(app).get("/api/pitch-deck/events");
    expect(res.status).toBe(400);
  });
});

// ---------------------------------------------------------------------------
// Part 3 — handleRevokePitchDeck pushes `event: revoked` to live SSE clients
// ---------------------------------------------------------------------------

describe("handleRevokePitchDeck — live SSE event emission", () => {
  let server: http.Server;

  afterEach(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it("emits `event: revoked\\ndata: {}` to a connected SSE client the moment revoke is called", async () => {
    vi.resetAllMocks();

    const TOKEN = "live-session-token";
    const REQUEST_ID = "req-abc";

    // Storage returns an approved request for both the SSE open and revoke calls.
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue({
      id: REQUEST_ID,
      status: "approved",
      accessToken: TOKEN,
      name: "Carol",
      tokenExpiresAt: new Date(Date.now() + 86_400_000),
    });
    mockStorage.getPitchDeckRequestById.mockResolvedValue({
      id: REQUEST_ID,
      status: "approved",
      accessToken: TOKEN,
    });
    mockStorage.updatePitchDeckRequest.mockResolvedValue({
      id: REQUEST_ID,
      status: "revoked",
      accessToken: null,
    });

    const app = buildSSEApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const { port } = server.address() as { port: number };

    // ---- Open SSE connection and wait for the initial `connected` event ----
    const receivedChunks: string[] = [];
    let sseRes: http.IncomingMessage | undefined;

    const sseConnected = new Promise<void>((resolve, reject) => {
      const req = http.get(
        `http://localhost:${port}/api/pitch-deck/events?token=${TOKEN}`,
        (res) => {
          sseRes = res;
          res.on("data", (chunk: Buffer) => {
            const text = chunk.toString();
            receivedChunks.push(text);
            if (text.includes("event: connected")) resolve();
          });
          res.on("error", reject);
        },
      );
      req.on("error", reject);
    });

    await sseConnected;

    // ---- Call revoke on the same server instance ----
    const revokeRes = await new Promise<{ status: number; body: string }>(
      (resolve, reject) => {
        const payload = Buffer.from(JSON.stringify({}));
        const opts: http.RequestOptions = {
          hostname: "localhost",
          port,
          path: `/api/pitch-deck/revoke/${REQUEST_ID}`,
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Content-Length": payload.length,
          },
        };
        const req = http.request(opts, (res) => {
          let body = "";
          res.on("data", (d) => (body += d.toString()));
          res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
        });
        req.on("error", reject);
        req.write(payload);
        req.end();
      },
    );

    expect(revokeRes.status).toBe(200);
    expect(JSON.parse(revokeRes.body).success).toBe(true);

    // Give the SSE event a moment to flush through the socket.
    await new Promise((r) => setTimeout(r, 80));

    const fullStream = receivedChunks.join("");

    // The client's addEventListener("revoked", …) fires on this exact text.
    expect(fullStream).toContain("event: revoked");
    expect(fullStream).toContain("data: {}");

    // The server closes the SSE stream after sending the revoked event.
    // The client's EventSource will see the connection close, which together
    // with the revoked event listener causes it to redirect to /?accessRevoked=1.
    expect(sseRes?.destroyed ?? sseRes?.readableEnded).toBe(true);
  });

  it("returns 404 when the request does not exist", async () => {
    vi.resetAllMocks();
    mockStorage.getPitchDeckRequestById.mockResolvedValue(undefined);
    const app = buildSSEApp();
    const res = await request(app).post("/api/pitch-deck/revoke/nonexistent");
    expect(res.status).toBe(404);
  });

  it("returns 400 when trying to revoke a non-approved request", async () => {
    vi.resetAllMocks();
    mockStorage.getPitchDeckRequestById.mockResolvedValue({
      id: "r1",
      status: "pending",
      accessToken: null,
    });
    const app = buildSSEApp();
    const res = await request(app).post("/api/pitch-deck/revoke/r1");
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/approved/i);
  });

  it("succeeds and returns success:true even when there are no active SSE clients", async () => {
    vi.resetAllMocks();
    mockStorage.getPitchDeckRequestById.mockResolvedValue({
      id: "r1",
      status: "approved",
      accessToken: "tok-no-clients",
    });
    mockStorage.updatePitchDeckRequest.mockResolvedValue({
      id: "r1",
      status: "revoked",
      accessToken: null,
    });
    const app = buildSSEApp();
    const res = await request(app).post("/api/pitch-deck/revoke/r1");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Part 4 — Home page revoked-access banner (documented flow)
// ---------------------------------------------------------------------------
//
// The Home.tsx component reads the `accessRevoked` query param on mount:
//
//   } else if (params.get("accessRevoked") === "1") {
//     setShowRevokedBanner(true);
//     setLocation("/", { replace: true });
//   }
//
// When `showRevokedBanner` is true, it renders a red banner:
//   "Your access to the pitch deck has been revoked."
//
// The banner is dismissed by clicking its close button, which calls:
//   onClick={() => setShowRevokedBanner(false)}
//
// Manual verification steps:
//   1. Navigate to /?accessRevoked=1 — banner appears in red.
//   2. URL immediately changes to / (replace: true strips the param).
//   3. Click the × button — banner disappears.
//   4. Hard-refresh / (no param) — banner does NOT reappear (no persistence).
//
// No automated test is written here because the frontend artifact has no
// vitest/jsdom test setup.  The server-side tests above confirm that the
// SSE revocation event and verify response shape produce exactly the URL
// `/?accessRevoked=1` that the banner logic expects.
// ---------------------------------------------------------------------------
