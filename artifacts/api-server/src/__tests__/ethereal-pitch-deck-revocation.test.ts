/**
 * Tests confirming that revoking an Ethereal.AI investor's access during an
 * active session immediately redirects them away from the deck.
 *
 * Mirrors pitch-deck-revocation.test.ts but targets the Ethereal-specific
 * code path in ethereal-routes.ts (its own sseClients Map, pushRevokedEvent,
 * and verify/revoke route handlers).
 *
 * Three layers covered:
 *  1. GET /api/ethereal/pitch-deck/verify — response shape contract
 *  2. GET /api/ethereal/pitch-deck/events — 403 for revoked/unknown tokens
 *  3. POST /api/ethereal/pitch-deck/revoke/:id — pushes SSE event to clients
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import express from "express";
import request from "supertest";
import http from "http";

// ---------------------------------------------------------------------------
// Mock storage BEFORE importing the routes that depend on it.
// ---------------------------------------------------------------------------

const mockStorage = vi.hoisted(() => ({
  getEtherealPitchDeckRequestByToken: vi.fn(),
  getEtherealPitchDeckRequestById: vi.fn(),
  updateEtherealPitchDeckRequest: vi.fn(),
  createEtherealEnquiry: vi.fn(),
  getAllEtherealEnquiries: vi.fn(),
  deleteEtherealEnquiry: vi.fn(),
  createEtherealPitchDeckRequest: vi.fn(),
  getAllEtherealPitchDeckRequests: vi.fn(),
  getEtherealPitchDeckRequestByEmail: vi.fn(),
  approveEtherealIfPending: vi.fn(),
  createEtherealPitchDeckView: vi.fn(),
  getEtherealPitchDeckViewSummary: vi.fn(),
  getEtherealSlideBreakdown: vi.fn(),
}));

vi.mock("../storage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../storage")>();
  return { ...actual, storage: mockStorage };
});

// Stub @workspace/db — only the runtime symbols imported by storage.ts
vi.mock("@workspace/db", () => ({
  etherealEnquiries: {},
  etherealPitchDeckRequests: { id: "id", status: "status", accessToken: "access_token" },
  etherealPitchDeckViews: { token: "token", slideIndex: "slide_index" },
  pitchDeckViews: {},
  pitchDeckRequests: {},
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

// Stub email service — not under test here
vi.mock("../email-service", () => ({
  sendEtherealInvestorAccessEmail: vi.fn().mockResolvedValue(true),
  sendEtherealEnquiryNotification: vi.fn().mockResolvedValue(true),
  sendEtherealPitchDeckRequestNotification: vi.fn().mockResolvedValue(true),
  sendInvestorAccessEmail: vi.fn().mockResolvedValue(true),
}));

// Stub logger
vi.mock("../lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { createEtherealSSEHandlers, registerEtherealRoutes } from "../routes/ethereal-routes";

// ---------------------------------------------------------------------------
// App builders
// ---------------------------------------------------------------------------

function buildVerifyApp() {
  const app = express();
  app.use(express.json());
  // Inject req.log so the handler doesn't throw on logger access
  app.use((req: any, _res: any, next: any) => {
    req.log = { error: vi.fn(), info: vi.fn() };
    next();
  });
  registerEtherealRoutes(app);
  return app;
}

/** Builds an app with a fake admin session so auth-gated routes work. */
function buildSSEApp() {
  const app = express();
  app.use(express.json());
  app.use((req: any, _res: any, next: any) => {
    req.log = { error: vi.fn(), info: vi.fn() };
    req.session = { isAdmin: true }; // bypass requireAuth for revoke
    next();
  });
  const handlers = createEtherealSSEHandlers();
  app.get("/api/ethereal/pitch-deck/events", handlers.handleEtherealEvents);
  app.post("/api/ethereal/pitch-deck/revoke/:id", handlers.handleRevokeEtherealPitchDeck);
  return app;
}

// ---------------------------------------------------------------------------
// Part 1 — verify endpoint response shape
// ---------------------------------------------------------------------------

describe("GET /api/ethereal/pitch-deck/verify — response shape contract", () => {
  let app: ReturnType<typeof buildVerifyApp>;

  beforeEach(() => {
    vi.resetAllMocks();
    app = buildVerifyApp();
  });

  it("returns { valid: true, name } for an approved, non-expired token", async () => {
    mockStorage.getEtherealPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "approved",
      name: "Alice",
      accessToken: "good-token",
      tokenExpiresAt: new Date(Date.now() + 86_400_000),
    });

    const res = await request(app).get("/api/ethereal/pitch-deck/verify?token=good-token");

    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(true);
    expect(res.body.name).toBe("Alice");
    expect(res.body.expired).toBeUndefined();
  });

  it("returns { valid: false } (no expired flag) for a revoked token → client redirects to /?accessRevoked=1", async () => {
    // After revocation the DB row has status: "revoked" and no access token.
    // valid: false WITHOUT expired: true drives the /?accessRevoked=1 redirect.
    mockStorage.getEtherealPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "revoked",
      accessToken: null,
    });

    const res = await request(app).get("/api/ethereal/pitch-deck/verify?token=revoked-token");

    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(false);
    expect(res.body.expired).toBeFalsy();
  });

  it("returns { valid: false } for an unknown token", async () => {
    mockStorage.getEtherealPitchDeckRequestByToken.mockResolvedValue(undefined);

    const res = await request(app).get("/api/ethereal/pitch-deck/verify?token=ghost");

    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(false);
    expect(res.body.expired).toBeFalsy();
  });

  it("returns { valid: false, expired: true } for a token past its expiry date", async () => {
    mockStorage.getEtherealPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "approved",
      name: "Bob",
      accessToken: "old-token",
      tokenExpiresAt: new Date(Date.now() - 1_000),
    });

    const res = await request(app).get("/api/ethereal/pitch-deck/verify?token=old-token");

    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(false);
    expect(res.body.expired).toBe(true);
  });

  it("returns { valid: false } when no token is supplied", async () => {
    const res = await request(app).get("/api/ethereal/pitch-deck/verify");
    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Part 2 — SSE events endpoint 403 gate
// ---------------------------------------------------------------------------

describe("createEtherealSSEHandlers — state isolation", () => {
  it("returns a fresh SSE client map for every factory call", () => {
    const first = createEtherealSSEHandlers();
    const second = createEtherealSSEHandlers();

    first.sseClients.set("token", new Set());

    expect(first.sseClients).not.toBe(second.sseClients);
    expect(second.sseClients.has("token")).toBe(false);
  });
});

describe("GET /api/ethereal/pitch-deck/events — 403 gates the SSE error-recovery path", () => {
  let app: ReturnType<typeof buildSSEApp>;

  beforeEach(() => {
    vi.resetAllMocks();
    app = buildSSEApp();
  });

  it("returns 403 for a revoked token → EventSource.onerror fires and re-verifies", async () => {
    mockStorage.getEtherealPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "revoked",
      accessToken: null,
    });

    const res = await request(app).get("/api/ethereal/pitch-deck/events?token=revoked-token");
    expect(res.status).toBe(403);
  });

  it("returns 403 for an unknown token", async () => {
    mockStorage.getEtherealPitchDeckRequestByToken.mockResolvedValue(undefined);

    const res = await request(app).get("/api/ethereal/pitch-deck/events?token=ghost");
    expect(res.status).toBe(403);
  });

  it("returns 400 when no token is provided", async () => {
    const res = await request(app).get("/api/ethereal/pitch-deck/events");
    expect(res.status).toBe(400);
  });
});

// ---------------------------------------------------------------------------
// Part 3 — Revoke pushes `event: revoked` to a live SSE client
// ---------------------------------------------------------------------------

describe("POST /api/ethereal/pitch-deck/revoke/:id — live SSE event emission", () => {
  let server: http.Server;

  afterEach(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it("emits `event: revoked\\ndata: {}` to a connected SSE client the moment revoke is called", async () => {
    vi.resetAllMocks();

    const TOKEN = "ethereal-live-session-token";
    const REQUEST_ID = "ethereal-req-abc";

    mockStorage.getEtherealPitchDeckRequestByToken.mockResolvedValue({
      id: REQUEST_ID,
      status: "approved",
      accessToken: TOKEN,
      name: "Carol",
      tokenExpiresAt: new Date(Date.now() + 86_400_000),
    });
    mockStorage.getEtherealPitchDeckRequestById.mockResolvedValue({
      id: REQUEST_ID,
      status: "approved",
      accessToken: TOKEN,
    });
    mockStorage.updateEtherealPitchDeckRequest.mockResolvedValue({
      id: REQUEST_ID,
      status: "revoked",
      accessToken: null,
    });

    const app = buildSSEApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const { port } = server.address() as { port: number };

    // ---- Open SSE connection and wait for the `connected` event ----
    const receivedChunks: string[] = [];
    let sseRes: http.IncomingMessage | undefined;

    const sseConnected = new Promise<void>((resolve, reject) => {
      const req = http.get(
        `http://localhost:${port}/api/ethereal/pitch-deck/events?token=${TOKEN}`,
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

    // ---- Call revoke on the same server ----
    const revokeRes = await new Promise<{ status: number; body: string }>(
      (resolve, reject) => {
        const payload = Buffer.from(JSON.stringify({}));
        const opts: http.RequestOptions = {
          hostname: "localhost",
          port,
          path: `/api/ethereal/pitch-deck/revoke/${REQUEST_ID}`,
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

    // Allow the SSE event to flush through the socket
    await new Promise((r) => setTimeout(r, 80));

    const fullStream = receivedChunks.join("");

    // The client's addEventListener("revoked", …) fires on this exact text
    expect(fullStream).toContain("event: revoked");
    expect(fullStream).toContain("data: {}");

    // Server closes the stream after sending the revoked event
    expect(sseRes?.destroyed ?? sseRes?.readableEnded).toBe(true);
  });

  it("returns 404 when the request does not exist", async () => {
    vi.resetAllMocks();
    mockStorage.getEtherealPitchDeckRequestById.mockResolvedValue(undefined);

    const app = buildSSEApp();
    const res = await request(app).post("/api/ethereal/pitch-deck/revoke/nonexistent");
    expect(res.status).toBe(404);
  });

  it("returns 400 when trying to revoke a non-approved request", async () => {
    vi.resetAllMocks();
    mockStorage.getEtherealPitchDeckRequestById.mockResolvedValue({
      id: "r1",
      status: "pending",
      accessToken: null,
    });

    const app = buildSSEApp();
    const res = await request(app).post("/api/ethereal/pitch-deck/revoke/r1");
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/approved/i);
  });

  it("succeeds and returns success:true even when there are no active SSE clients", async () => {
    vi.resetAllMocks();
    mockStorage.getEtherealPitchDeckRequestById.mockResolvedValue({
      id: "r1",
      status: "approved",
      accessToken: "tok-no-clients",
    });
    mockStorage.updateEtherealPitchDeckRequest.mockResolvedValue({
      id: "r1",
      status: "revoked",
      accessToken: null,
    });

    const app = buildSSEApp();
    const res = await request(app).post("/api/ethereal/pitch-deck/revoke/r1");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Part 4 — Frontend revocation banner (documented flow)
// ---------------------------------------------------------------------------
//
// PitchDeck.tsx listens for `event: revoked` on the SSE stream. On receiving
// it, the component shows a full-screen banner:
//   "Your access has been revoked by the administrator."
// Navigation is disabled and slide tracking stops.
//
// The Home page (/ethereal-ai/) reads the `accessRevoked` query param on mount:
//   if (params.get("accessRevoked") === "1") setShowRevokedBanner(true)
//
// Manual verification steps:
//   1. Admin approves a request and the investor opens the pitch deck.
//   2. Admin clicks Revoke — the investor's deck immediately shows the banner.
//   3. Navigate to /?accessRevoked=1 — banner appears.
//   4. URL immediately changes to / (replace: true strips the param).
//   5. Hard-refresh / — banner does NOT reappear (no persistence).
//
// No automated test is written here because the frontend artifact has no
// vitest/jsdom test setup. The server-side tests above confirm that the SSE
// revocation event and verify response shape produce the correct state for
// the banner logic.
// ---------------------------------------------------------------------------
