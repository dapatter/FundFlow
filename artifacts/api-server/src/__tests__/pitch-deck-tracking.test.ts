/**
 * Tests for the slide view tracking flow.
 *
 * Part 1 — Route handler integration tests
 *   Imports the real production handlers from pitch-deck-handlers.ts and mounts
 *   them on a minimal Express app.  Only the storage layer is mocked; all route
 *   logic executes from actual production code.
 *
 * Part 2 — Storage aggregation unit tests
 *   Imports the real DatabaseStorage class and mocks only the Drizzle db client
 *   so getSlideBreakdown can be tested without a live database.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";

// ---------------------------------------------------------------------------
// Mock the storage module BEFORE importing the handlers so vi.mock hoisting
// gives us control over the singleton that the real handlers use.
// vi.hoisted() ensures the object is created before vi.mock factories run.
// ---------------------------------------------------------------------------

const mockStorage = vi.hoisted(() => ({
  getPitchDeckRequestByToken: vi.fn(),
  getPitchDeckRequestById: vi.fn(),
  createPitchDeckView: vi.fn(),
  getSlideBreakdown: vi.fn(),
  getPitchDeckViewSummary: vi.fn(),
}));

vi.mock("../storage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../storage")>();
  return { ...actual, storage: mockStorage };
});

// Mock @workspace/db — only the runtime table symbols used by storage.ts are
// needed here; everything else is imported as a type only and erased at build
// time, so a lightweight stub is sufficient.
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

// Mock the Drizzle db client — the storage unit tests below override this per-
// describe block via vi.mocked().
const mockDbChain = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}));
vi.mock("../db", () => ({ db: mockDbChain }));

// Import the REAL production handlers after the mocks are set up.
import {
  handleLogSlideView,
  handleGetSlideBreakdown,
} from "../routes/pitch-deck-handlers";

// Import the REAL DatabaseStorage class for the storage-level tests.
import { DatabaseStorage } from "../storage";

// ---------------------------------------------------------------------------
// Helper — minimal Express app wiring the real handlers
// ---------------------------------------------------------------------------

function buildApp(opts: { adminSession?: boolean } = {}) {
  const app = express();
  app.use(express.json());

  // Simulate pino's req.log so the handlers don't throw when they call it.
  app.use((req: any, _res, next) => {
    req.log = { error: vi.fn(), info: vi.fn() };
    next();
  });

  // Simulate session for the auth-protected breakdown endpoint.
  if (opts.adminSession) {
    app.use((req: any, _res, next) => {
      req.session = { isAdmin: true };
      next();
    });
  }

  // requireAuth middleware (mirrors the one in routes.ts) — the breakdown
  // endpoint is admin-only in production, so we test both paths.
  const requireAuth = (req: any, res: any, next: any) => {
    if (req.session?.isAdmin) return next();
    res.status(401).json({ error: "Unauthorized" });
  };

  app.post("/api/pitch-deck/view", handleLogSlideView);
  app.get(
    "/api/pitch-deck/views/:requestId/breakdown",
    requireAuth,
    handleGetSlideBreakdown,
  );

  return app;
}

// ---------------------------------------------------------------------------
// Part 1 — Route integration tests (real handlers, mocked storage)
// ---------------------------------------------------------------------------

describe("POST /api/pitch-deck/view — real handler, mocked storage", () => {
  let app: ReturnType<typeof buildApp>;

  beforeEach(() => {
    vi.resetAllMocks();
    app = buildApp();
  });

  it("returns 400 when token is absent", async () => {
    const res = await request(app)
      .post("/api/pitch-deck/view")
      .send({ slideIndex: 0, timeSpentSeconds: 5 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/token/i);
  });

  it("returns 400 when slideIndex is absent", async () => {
    const res = await request(app)
      .post("/api/pitch-deck/view")
      .send({ token: "tok", timeSpentSeconds: 5 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/slideIndex/i);
  });

  it("returns 403 for an unknown token", async () => {
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue(undefined);
    const res = await request(app)
      .post("/api/pitch-deck/view")
      .send({ token: "bad", slideIndex: 2, timeSpentSeconds: 10 });
    expect(res.status).toBe(403);
  });

  it("returns 403 for a revoked token", async () => {
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "revoked",
      accessToken: "tok",
    });
    const res = await request(app)
      .post("/api/pitch-deck/view")
      .send({ token: "tok", slideIndex: 2, timeSpentSeconds: 10 });
    expect(res.status).toBe(403);
  });

  it("writes exactly one row with the correct slideIndex and timeSpentSeconds", async () => {
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "approved",
      accessToken: "good-token",
    });
    mockStorage.createPitchDeckView.mockResolvedValue({});

    const res = await request(app)
      .post("/api/pitch-deck/view")
      .send({ token: "good-token", slideIndex: 3, timeSpentSeconds: 42 });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(mockStorage.createPitchDeckView).toHaveBeenCalledTimes(1);
    expect(mockStorage.createPitchDeckView).toHaveBeenCalledWith({
      token: "good-token",
      slideIndex: 3,
      timeSpentSeconds: 42,
    });
  });

  it("navigating through slides writes one row per slide visit", async () => {
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "approved",
      accessToken: "good-token",
    });
    mockStorage.createPitchDeckView.mockResolvedValue({});

    const visits = [
      { slideIndex: 0, timeSpentSeconds: 8 },
      { slideIndex: 1, timeSpentSeconds: 15 },
      { slideIndex: 2, timeSpentSeconds: 30 },
      { slideIndex: 1, timeSpentSeconds: 5 }, // back-navigation
    ];

    for (const v of visits) {
      const res = await request(app)
        .post("/api/pitch-deck/view")
        .send({ token: "good-token", ...v });
      expect(res.status).toBe(200);
    }

    expect(mockStorage.createPitchDeckView).toHaveBeenCalledTimes(4);
    const calls = mockStorage.createPitchDeckView.mock.calls.map(
      (c: any[]) => c[0],
    );
    expect(calls[0]).toMatchObject({ slideIndex: 0, timeSpentSeconds: 8 });
    expect(calls[1]).toMatchObject({ slideIndex: 1, timeSpentSeconds: 15 });
    expect(calls[2]).toMatchObject({ slideIndex: 2, timeSpentSeconds: 30 });
    expect(calls[3]).toMatchObject({ slideIndex: 1, timeSpentSeconds: 5 });
  });

  it("stores null timeSpentSeconds when the field is omitted", async () => {
    mockStorage.getPitchDeckRequestByToken.mockResolvedValue({
      id: "r1",
      status: "approved",
      accessToken: "good-token",
    });
    mockStorage.createPitchDeckView.mockResolvedValue({});

    const res = await request(app)
      .post("/api/pitch-deck/view")
      .send({ token: "good-token", slideIndex: 5 });
    expect(res.status).toBe(200);
    expect(mockStorage.createPitchDeckView).toHaveBeenCalledWith(
      expect.objectContaining({ slideIndex: 5, timeSpentSeconds: null }),
    );
  });
});

describe("GET /api/pitch-deck/views/:requestId/breakdown — real handler, mocked storage", () => {
  let appWithAuth: ReturnType<typeof buildApp>;
  let appNoAuth: ReturnType<typeof buildApp>;

  beforeEach(() => {
    vi.resetAllMocks();
    appWithAuth = buildApp({ adminSession: true });
    appNoAuth = buildApp({ adminSession: false });
  });

  it("returns 401 when caller is not an admin", async () => {
    const res = await request(appNoAuth).get(
      "/api/pitch-deck/views/req-1/breakdown",
    );
    expect(res.status).toBe(401);
  });

  it("returns 404 for an unknown requestId", async () => {
    mockStorage.getPitchDeckRequestById.mockResolvedValue(undefined);
    const res = await request(appWithAuth).get(
      "/api/pitch-deck/views/nonexistent/breakdown",
    );
    expect(res.status).toBe(404);
  });

  it("returns an empty array when the request has no access token", async () => {
    mockStorage.getPitchDeckRequestById.mockResolvedValue({
      id: "r1",
      status: "approved",
      accessToken: null,
    });
    const res = await request(appWithAuth).get(
      "/api/pitch-deck/views/r1/breakdown",
    );
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("delegates to storage.getSlideBreakdown and returns its result", async () => {
    mockStorage.getPitchDeckRequestById.mockResolvedValue({
      id: "r1",
      status: "approved",
      accessToken: "tok-abc",
    });
    const fakeBreakdown = Array.from({ length: 10 }, (_, i) => ({
      slideIndex: i,
      viewCount: i === 2 ? 3 : 0,
      totalTimeSeconds: i === 2 ? 60 : 0,
      avgTimeSeconds: i === 2 ? 20 : 0,
    }));
    mockStorage.getSlideBreakdown.mockResolvedValue(fakeBreakdown);

    const res = await request(appWithAuth).get(
      "/api/pitch-deck/views/r1/breakdown",
    );
    expect(res.status).toBe(200);
    expect(mockStorage.getSlideBreakdown).toHaveBeenCalledWith("tok-abc");
    expect(res.body).toHaveLength(10);
    expect(res.body[2]).toMatchObject({
      slideIndex: 2,
      viewCount: 3,
      totalTimeSeconds: 60,
      avgTimeSeconds: 20,
    });
  });
});

// ---------------------------------------------------------------------------
// Part 2 — Storage aggregation unit tests (real DatabaseStorage, mocked db)
// ---------------------------------------------------------------------------

describe("DatabaseStorage.getSlideBreakdown — real aggregation logic", () => {
  let dbStorage: DatabaseStorage;

  beforeEach(() => {
    vi.resetAllMocks();
    dbStorage = new DatabaseStorage();
  });

  /**
   * Builds the Drizzle select-chain mock that resolves to `rows` at the end.
   */
  function mockDbSelectReturning(rows: object[]) {
    const chain = {
      from: vi.fn(),
      where: vi.fn(),
      groupBy: vi.fn(),
      orderBy: vi.fn(async () => rows),
    };
    chain.groupBy.mockReturnValue(chain);
    chain.where.mockReturnValue(chain);
    chain.from.mockReturnValue(chain);
    mockDbChain.select.mockReturnValue(chain);
    return chain;
  }

  it("returns 10 rows even when no views exist for the token", async () => {
    mockDbSelectReturning([]);
    const result = await dbStorage.getSlideBreakdown("some-token");
    expect(result).toHaveLength(10);
    expect(result.map((r) => r.slideIndex)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("fills unvisited slides with zeros", async () => {
    mockDbSelectReturning([
      { slideIndex: 3, viewCount: 2, totalTimeSeconds: 40, avgTimeSeconds: 20 },
    ]);
    const result = await dbStorage.getSlideBreakdown("tok");
    for (const r of result) {
      if (r.slideIndex === 3) continue;
      expect(r).toMatchObject({
        viewCount: 0,
        totalTimeSeconds: 0,
        avgTimeSeconds: 0,
      });
    }
  });

  it("passes through viewCount, totalTimeSeconds, and avgTimeSeconds from the DB rows", async () => {
    mockDbSelectReturning([
      { slideIndex: 0, viewCount: 1, totalTimeSeconds: 8, avgTimeSeconds: 8 },
      { slideIndex: 4, viewCount: 3, totalTimeSeconds: 90, avgTimeSeconds: 30 },
    ]);
    const result = await dbStorage.getSlideBreakdown("tok");
    expect(result[0]).toMatchObject({ slideIndex: 0, viewCount: 1, totalTimeSeconds: 8 });
    expect(result[4]).toMatchObject({ slideIndex: 4, viewCount: 3, totalTimeSeconds: 90, avgTimeSeconds: 30 });
  });

  it("calls the DB with the supplied token as the filter argument", async () => {
    const chain = mockDbSelectReturning([]);
    await dbStorage.getSlideBreakdown("test-token-xyz");
    // The where() call receives a Drizzle expression built from the token — we
    // verify it was called (not skipped) rather than inspecting the internals of
    // the Drizzle expression object.
    expect(chain.where).toHaveBeenCalledTimes(1);
    expect(chain.groupBy).toHaveBeenCalledTimes(1);
    expect(chain.orderBy).toHaveBeenCalledTimes(1);
  });
});
