/**
 * Tests confirming that SENDER_EMAIL / SENDER_NAME env vars flow
 * through to the outgoing Resend API call, and that fallback defaults are used
 * when the vars are absent.
 *
 * Strategy:
 *  - Stub the global `fetch` so no real HTTP call is made.
 *  - Set RESEND_API_KEY so sendInvestorAccessEmail routes to the Resend fetch
 *    path (Brevo SMTP and Brevo HTTP are skipped because their keys are absent).
 *  - Mock `gmailOAuthService` to return null (safety net — Gmail is never
 *    reached because Resend succeeds first).
 *  - Set / delete process.env vars before each test and verify the `from`
 *    field in the fetch body matches what we expect.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ---------------------------------------------------------------------------
// Capture the body passed to fetch so we can assert on `from`.
// ---------------------------------------------------------------------------
const mockFetch = vi.fn();

vi.stubGlobal("fetch", mockFetch);

// Prevent Gmail fallback (safety net only — Resend path succeeds first).
vi.mock("../oauth-service", () => ({
  gmailOAuthService: { getValidAccessToken: vi.fn().mockResolvedValue(null) },
}));

// Stub the logger so test output stays clean.
vi.mock("../lib/logger", () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

// Import AFTER mocks are registered.
import {
  sendInvestorAccessEmail,
  checkBrevoConfig,
  getSenderConfig,
  DEFAULT_SENDER_EMAIL,
  DEFAULT_SENDER_NAME,
} from "../email-service";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const CALL_OPTS = {
  to: "investor@example.com",
  name: "Test Investor",
  accessUrl: "https://example.com/deck?token=abc",
  expiryDate: "2026-12-31",
};

function clearSenderEnv() {
  delete process.env.SENDER_EMAIL;
  delete process.env.SENDER_NAME;
}

function clearBrevoEnv() {
  delete process.env.BREVO_SMTP_USER;
  delete process.env.BREVO_SMTP_KEY;
  delete process.env.BREVO_API_KEY;
}

/** Make fetch return a successful Resend-style response. */
function mockResendSuccess() {
  mockFetch.mockResolvedValue({
    ok: true,
    json: async () => ({ id: "test-id" }),
    text: async () => "",
  });
}

/** Make fetch return a Resend-style error response. */
function mockResendFailure(msg = "invalid api key") {
  mockFetch.mockResolvedValue({
    ok: false,
    status: 403,
    json: async () => ({ message: msg }),
    text: async () => msg,
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("getSenderConfig()", () => {
  afterEach(clearSenderEnv);

  it("returns defaults when env vars are absent", () => {
    clearSenderEnv();
    const cfg = getSenderConfig();
    expect(cfg.email).toBe(DEFAULT_SENDER_EMAIL);
    expect(cfg.name).toBe(DEFAULT_SENDER_NAME);
  });

  it("returns env-var values when both are set", () => {
    process.env.SENDER_EMAIL = "custom@example.com";
    process.env.SENDER_NAME = "Custom Sender";
    const cfg = getSenderConfig();
    expect(cfg.email).toBe("custom@example.com");
    expect(cfg.name).toBe("Custom Sender");
  });

  it("mixes env override with default — email overridden, name default", () => {
    process.env.SENDER_EMAIL = "override@example.com";
    delete process.env.SENDER_NAME;
    const cfg = getSenderConfig();
    expect(cfg.email).toBe("override@example.com");
    expect(cfg.name).toBe(DEFAULT_SENDER_NAME);
  });

  it("mixes env override with default — name overridden, email default", () => {
    delete process.env.SENDER_EMAIL;
    process.env.SENDER_NAME = "Override Name";
    const cfg = getSenderConfig();
    expect(cfg.email).toBe(DEFAULT_SENDER_EMAIL);
    expect(cfg.name).toBe("Override Name");
  });
});

describe("checkBrevoConfig()", () => {
  afterEach(clearSenderEnv);

  it("reports defaults and usingDefaults=true when env vars are absent", () => {
    clearSenderEnv();
    const result = checkBrevoConfig();
    expect(result.senderEmail).toBe(DEFAULT_SENDER_EMAIL);
    expect(result.senderName).toBe(DEFAULT_SENDER_NAME);
    expect(result.usingDefaults.email).toBe(true);
    expect(result.usingDefaults.name).toBe(true);
  });

  it("reports env values and usingDefaults=false when env vars are set", () => {
    process.env.SENDER_EMAIL = "brevo@example.com";
    process.env.SENDER_NAME = "Brevo Sender";
    const result = checkBrevoConfig();
    expect(result.senderEmail).toBe("brevo@example.com");
    expect(result.senderName).toBe("Brevo Sender");
    expect(result.usingDefaults.email).toBe(false);
    expect(result.usingDefaults.name).toBe(false);
  });

  it("reports mixed usingDefaults when only one var is set", () => {
    process.env.SENDER_EMAIL = "only-email@example.com";
    delete process.env.SENDER_NAME;
    const result = checkBrevoConfig();
    expect(result.usingDefaults.email).toBe(false);
    expect(result.usingDefaults.name).toBe(true);
  });
});

describe("sendInvestorAccessEmail() — Resend `from` field", () => {
  beforeEach(() => {
    mockFetch.mockClear();
    mockResendSuccess();
    clearSenderEnv();
    clearBrevoEnv();
    // Ensure the code reaches the Resend fetch path.
    process.env.RESEND_API_KEY = "re_test_key";
  });

  afterEach(() => {
    clearSenderEnv();
    clearBrevoEnv();
    delete process.env.RESEND_API_KEY;
  });

  it("uses default sender when env vars are absent", async () => {
    await sendInvestorAccessEmail(CALL_OPTS);

    expect(mockFetch).toHaveBeenCalledOnce();
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as { from: string };
    expect(body.from).toBe(`${DEFAULT_SENDER_NAME} <${DEFAULT_SENDER_EMAIL}>`);
  });

  it("uses SENDER_EMAIL override in the from field", async () => {
    process.env.SENDER_EMAIL = "custom@acme.com";

    await sendInvestorAccessEmail(CALL_OPTS);

    expect(mockFetch).toHaveBeenCalledOnce();
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as { from: string };
    expect(body.from).toContain("custom@acme.com");
    expect(body.from).toBe(`${DEFAULT_SENDER_NAME} <custom@acme.com>`);
  });

  it("uses SENDER_NAME override in the from field", async () => {
    process.env.SENDER_NAME = "My Fund";

    await sendInvestorAccessEmail(CALL_OPTS);

    expect(mockFetch).toHaveBeenCalledOnce();
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as { from: string };
    expect(body.from).toContain("My Fund");
    expect(body.from).toBe(`My Fund <${DEFAULT_SENDER_EMAIL}>`);
  });

  it("uses both SENDER_EMAIL and SENDER_NAME when set", async () => {
    process.env.SENDER_EMAIL = "sender@myfund.io";
    process.env.SENDER_NAME = "My Fund";

    await sendInvestorAccessEmail(CALL_OPTS);

    expect(mockFetch).toHaveBeenCalledOnce();
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as { from: string };
    expect(body.from).toBe("My Fund <sender@myfund.io>");
  });

  it("still sends to the correct recipient regardless of sender override", async () => {
    process.env.SENDER_EMAIL = "sender@myfund.io";
    process.env.SENDER_NAME = "My Fund";

    await sendInvestorAccessEmail(CALL_OPTS);

    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as { to: string[] };
    expect(body.to[0]).toContain(CALL_OPTS.to);
  });

  it("returns true when Resend succeeds", async () => {
    const result = await sendInvestorAccessEmail(CALL_OPTS);
    expect(result).toBe(true);
  });

  it("returns false when Resend returns an error", async () => {
    mockResendFailure("invalid api key");

    const result = await sendInvestorAccessEmail(CALL_OPTS);
    expect(result).toBe(false);
  });
});
