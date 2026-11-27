/**
 * Route-level tests for the AI deal assistant:
 * - the name+email lead gate cannot be bypassed by trimming message history
 * - lead fields never reach model context (no prompt injection surface)
 * - malicious lead payloads are rejected
 * - /api/chat/lead persists the lead (contact + investor enquiry)
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import express from "express";
import request from "supertest";

vi.mock("../storage", () => ({
  storage: {
    getDealBySlug: vi.fn(async (slug: string) => ({ id: "deal-1", slug })),
    upsertContactFromLead: vi.fn(async () => ({ id: "contact-1" })),
    tagContactWithDeal: vi.fn(async () => undefined),
    createInvestorEnquiry: vi.fn(async () => ({ id: "enquiry-1" })),
  },
}));
vi.mock("../email-service", () => ({
  sendEnquiryNotificationEmail: vi.fn(async () => undefined),
}));
vi.mock("./crm-routes", () => ({
  upsertLeadCentral: vi.fn(async () => undefined),
}));
// The lead route imports crm-routes lazily by path — mock via module id used in source
vi.mock("../routes/crm-routes", () => ({
  upsertLeadCentral: vi.fn(async () => undefined),
}));

import { registerChatRoutes, __resetChatState } from "../routes/chat-routes";
import { storage } from "../storage";

const fetchMock = vi.fn(async () => ({
  ok: true,
  json: async () => ({ choices: [{ message: { content: "Grounded answer." } }] }),
})) as any;

function makeApp() {
  const app = express();
  app.use(express.json());
  registerChatRoutes(app);
  return app;
}

const userMsg = (content: string) => ({ role: "user", content });

describe("AI deal assistant lead gate", () => {
  let app: express.Express;

  beforeEach(() => {
    __resetChatState();
    process.env.AI_INTEGRATIONS_OPENAI_API_KEY = "test-key";
    process.env.AI_INTEGRATIONS_OPENAI_BASE_URL = "https://ai.example.com/v1";
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockClear();
    app = makeApp();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("answers the first two turns, then requires a lead", async () => {
    for (let i = 0; i < 2; i++) {
      const res = await request(app)
        .post("/api/chat")
        .send({ site: "ethereal", messages: [userMsg(`question ${i}`)] });
      expect(res.status).toBe(200);
      expect(res.body.reply).toBe("Grounded answer.");
    }
    const gated = await request(app)
      .post("/api/chat")
      .send({ site: "ethereal", messages: [userMsg("third question")] });
    expect(gated.status).toBe(200);
    expect(gated.body.needsLead).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("cannot be bypassed by trimming the message history (server-side per-IP count)", async () => {
    // Each request pretends to be a brand-new one-message conversation.
    await request(app).post("/api/chat").send({ site: "ethereal", messages: [userMsg("q1")] });
    await request(app).post("/api/chat").send({ site: "ethereal", messages: [userMsg("q2")] });
    const third = await request(app)
      .post("/api/chat")
      .send({ site: "ethereal", messages: [userMsg("q3, fresh history")] });
    expect(third.body.needsLead).toBe(true);
  });

  it("does NOT unlock for fabricated inline lead fields — only a server-issued token counts", async () => {
    await request(app).post("/api/chat").send({ site: "ethereal", messages: [userMsg("q1")] });
    await request(app).post("/api/chat").send({ site: "ethereal", messages: [userMsg("q2")] });
    const inline = await request(app)
      .post("/api/chat")
      .send({
        site: "ethereal",
        lead: { name: "Jane Doe", email: "jane@example.com" },
        messages: [userMsg("q3 with unpersisted inline lead")],
      });
    expect(inline.body.needsLead).toBe(true);

    // Forged / malformed tokens are rejected too.
    const forged = await request(app)
      .post("/api/chat")
      .send({
        site: "ethereal",
        leadToken: Buffer.from(JSON.stringify({ site: "ethereal", exp: Date.now() + 1e7 })).toString("base64url") + ".forgedsig",
        messages: [userMsg("q3 forged token")],
      });
    expect(forged.body.needsLead).toBe(true);
  });

  it("unlocks with a token issued after the lead is persisted, keeps lead out of model context, and rejects cross-site tokens", async () => {
    await request(app).post("/api/chat").send({ site: "ethereal", messages: [userMsg("q1")] });
    await request(app).post("/api/chat").send({ site: "ethereal", messages: [userMsg("q2")] });

    const leadRes = await request(app)
      .post("/api/chat/lead")
      .send({ site: "ethereal", name: "Jane Doe", email: "jane@example.com" });
    expect(leadRes.status).toBe(200);
    const token = leadRes.body.leadToken;
    expect(typeof token).toBe("string");

    const res = await request(app)
      .post("/api/chat")
      .send({ site: "ethereal", leadToken: token, messages: [userMsg("q3 with token")] });
    expect(res.status).toBe(200);
    expect(res.body.reply).toBe("Grounded answer.");

    // Lead details must never reach model context.
    const lastCall = fetchMock.mock.calls.at(-1)!;
    const body = JSON.parse(lastCall[1].body);
    expect(JSON.stringify(body.messages)).not.toContain("jane@example.com");

    // A token for one site does not unlock another.
    const cross = await request(app)
      .post("/api/chat")
      .send({ site: "vtnam", leadToken: token, messages: [userMsg("q1")] });
    // vtnam still within free turns here, so force the gate first
    await request(app).post("/api/chat").send({ site: "vtnam", messages: [userMsg("q2")] });
    await request(app).post("/api/chat").send({ site: "vtnam", messages: [userMsg("q3")] });
    const gatedCross = await request(app)
      .post("/api/chat")
      .send({ site: "vtnam", leadToken: token, messages: [userMsg("q4")] });
    expect(gatedCross.body.needsLead).toBe(true);
    expect(cross.status).toBe(200);
  });
});

describe("POST /api/chat/lead", () => {
  let app: express.Express;

  beforeEach(() => {
    __resetChatState();
    app = makeApp();
    vi.clearAllMocks();
  });

  it("persists a valid lead as contact + investor enquiry", async () => {
    const res = await request(app)
      .post("/api/chat/lead")
      .send({ site: "ethereal", name: "Jane Doe", email: "jane@example.com", question: "Min investment?" });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(storage.upsertContactFromLead).toHaveBeenCalledWith(
      expect.objectContaining({ email: "jane@example.com", firstName: "Jane", source: "ai-deal-assistant:ethereal" }),
    );
    expect(storage.createInvestorEnquiry).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Jane Doe",
        email: "jane@example.com",
        referralSource: "ai-deal-assistant:ethereal",
      }),
    );
  });

  it("rejects malicious or invalid lead payloads", async () => {
    const bad = [
      { site: "ethereal", name: "", email: "jane@example.com" },
      { site: "ethereal", name: "Jane", email: "not-an-email" },
      { site: "ethereal", name: "Jane {{system}} <script>", email: "jane@example.com" },
      { site: "nope", name: "Jane Doe", email: "jane@example.com" },
    ];
    for (const payload of bad) {
      const res = await request(app).post("/api/chat/lead").send(payload);
      expect(res.status).toBe(400);
      expect(storage.upsertContactFromLead).not.toHaveBeenCalled();
    }
  });
});

describe("per-visitor limits behind the deployment proxy", () => {
  let app: express.Express;

  beforeEach(() => {
    __resetChatState();
    process.env.AI_INTEGRATIONS_OPENAI_API_KEY = "test-key";
    process.env.AI_INTEGRATIONS_OPENAI_BASE_URL = "https://ai.example.com/v1";
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockClear();
    app = makeApp();
  });

  afterEach(() => vi.unstubAllGlobals());

  it("gives each forwarded client IP its own free-turn allowance", async () => {
    // Visitor A exhausts their free turns…
    for (const q of ["a1", "a2", "a3"]) {
      await request(app)
        .post("/api/chat")
        .set("X-Forwarded-For", "203.0.113.10")
        .send({ site: "ethereal", messages: [userMsg(q)] });
    }
    const aGated = await request(app)
      .post("/api/chat")
      .set("X-Forwarded-For", "203.0.113.10")
      .send({ site: "ethereal", messages: [userMsg("a4")] });
    expect(aGated.body.needsLead).toBe(true);

    // …but visitor B (different forwarded IP behind the same proxy) is unaffected.
    const b = await request(app)
      .post("/api/chat")
      .set("X-Forwarded-For", "198.51.100.20")
      .send({ site: "ethereal", messages: [userMsg("b1")] });
    expect(b.status).toBe(200);
    expect(b.body.reply).toBe("Grounded answer.");
  });

  it("applies the lead submission rate limit per forwarded client IP", async () => {
    for (let i = 0; i < 5; i++) {
      const r = await request(app)
        .post("/api/chat/lead")
        .set("X-Forwarded-For", "203.0.113.10")
        .send({ site: "ethereal", name: "Jane Doe", email: `jane${i}@example.com` });
      expect(r.status).toBe(200);
    }
    const sixth = await request(app)
      .post("/api/chat/lead")
      .set("X-Forwarded-For", "203.0.113.10")
      .send({ site: "ethereal", name: "Jane Doe", email: "jane6@example.com" });
    expect(sixth.status).toBe(429);

    const other = await request(app)
      .post("/api/chat/lead")
      .set("X-Forwarded-For", "198.51.100.20")
      .send({ site: "ethereal", name: "John Doe", email: "john@example.com" });
    expect(other.status).toBe(200);
  });
});

describe("gateway request configuration", () => {
  beforeEach(() => {
    __resetChatState();
    process.env.AI_INTEGRATIONS_OPENAI_API_KEY = "test-key";
    process.env.AI_INTEGRATIONS_OPENAI_BASE_URL = "https://ai.example.com/v1";
    delete process.env.SITE_CHAT_MODEL;
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockClear();
  });

  afterEach(() => vi.unstubAllGlobals());

  it("uses the supported default gateway model (gpt-5.6-luna) at the chat/completions endpoint", async () => {
    const app = makeApp();
    const res = await request(app)
      .post("/api/chat")
      .send({ site: "ethereal", messages: [userMsg("q1")] });
    expect(res.status).toBe(200);
    const [url, init] = fetchMock.mock.calls.at(-1)!;
    expect(url).toBe("https://ai.example.com/v1/chat/completions");
    const body = JSON.parse(init.body);
    // Documented Replit AI Integrations model (cost-effective, high-volume tier).
    // Verified end-to-end against the live gateway; pin it so an unsupported
    // default cannot silently ship.
    expect(body.model).toBe("gpt-5.6-luna");
  });

  it("honours SITE_CHAT_MODEL override", async () => {
    process.env.SITE_CHAT_MODEL = "gpt-5.6-terra";
    const app = makeApp();
    await request(app).post("/api/chat").send({ site: "ethereal", messages: [userMsg("q1")] });
    const body = JSON.parse(fetchMock.mock.calls.at(-1)![1].body);
    expect(body.model).toBe("gpt-5.6-terra");
    delete process.env.SITE_CHAT_MODEL;
  });
});
