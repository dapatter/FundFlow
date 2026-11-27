/**
 * Tests confirming that sendApplicationConfirmationEmail reaches the applicant
 * reliably across the provider cascade (Brevo API → Resend → all-fail).
 *
 * Strategy:
 *  - Stub global `fetch` so no real HTTP calls are made.
 *  - Skip the Brevo SMTP (nodemailer) path by keeping BREVO_SMTP_USER /
 *    BREVO_SMTP_KEY unset — the function falls through to the fetch paths.
 *  - Assert on recipient address, subject format, return value.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ---------------------------------------------------------------------------
// Stub global fetch before any module is imported.
// ---------------------------------------------------------------------------
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

// Stub logger so test output stays clean.
vi.mock("../lib/logger", () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

// Import AFTER mocks are registered.
import { sendApplicationConfirmationEmail } from "../email-service";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const SAMPLE_APP = {
  applicant1Name: "Jane Doe",
  email: "jane@example.com",
  investmentAmountUsd: 250000,
  numberOfUnits: 10,
};

const EXPECTED_RECIPIENT = SAMPLE_APP.email;
const EXPECTED_SUBJECT = `Application Received — VTNAM Sports Management LLC (USD $${SAMPLE_APP.investmentAmountUsd.toLocaleString()})`;

function clearProviderEnv() {
  delete process.env.BREVO_SMTP_USER;
  delete process.env.BREVO_SMTP_KEY;
  delete process.env.BREVO_API_KEY;
  delete process.env.RESEND_API_KEY;
}

function mockFetchSuccess() {
  mockFetch.mockResolvedValue({
    ok: true,
    json: async () => ({ messageId: "test-id" }),
    text: async () => "",
  });
}

function mockFetchFailure() {
  mockFetch.mockResolvedValue({
    ok: false,
    status: 403,
    json: async () => ({ message: "unauthorized" }),
    text: async () => "unauthorized",
  });
}

// ---------------------------------------------------------------------------
// Tests — Brevo API path
// ---------------------------------------------------------------------------

describe("sendApplicationConfirmationEmail() — Brevo API path", () => {
  beforeEach(() => {
    mockFetch.mockClear();
    clearProviderEnv();
    mockFetchSuccess();
    process.env.BREVO_API_KEY = "brevo-test-key";
  });

  afterEach(clearProviderEnv);

  it("sends to the correct applicant recipient", async () => {
    await sendApplicationConfirmationEmail(SAMPLE_APP);

    expect(mockFetch).toHaveBeenCalledOnce();
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as {
      to: { email: string }[];
    };
    expect(body.to[0].email).toBe(EXPECTED_RECIPIENT);
  });

  it("uses the correct subject format with investment amount", async () => {
    await sendApplicationConfirmationEmail(SAMPLE_APP);

    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as {
      subject: string;
    };
    expect(body.subject).toBe(EXPECTED_SUBJECT);
  });

  it("returns true when Brevo API succeeds", async () => {
    const result = await sendApplicationConfirmationEmail(SAMPLE_APP);
    expect(result).toBe(true);
  });

  it("calls the Brevo API endpoint", async () => {
    await sendApplicationConfirmationEmail(SAMPLE_APP);

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
  });
});

// ---------------------------------------------------------------------------
// Tests — Resend path (Brevo API key absent)
// ---------------------------------------------------------------------------

describe("sendApplicationConfirmationEmail() — Resend path", () => {
  beforeEach(() => {
    mockFetch.mockClear();
    clearProviderEnv();
    mockFetchSuccess();
    process.env.RESEND_API_KEY = "re_test_key";
  });

  afterEach(clearProviderEnv);

  it("sends to the correct applicant recipient", async () => {
    await sendApplicationConfirmationEmail(SAMPLE_APP);

    expect(mockFetch).toHaveBeenCalledOnce();
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as {
      to: string[];
    };
    // Resend uses "Name <email>" format — extract the email
    expect(body.to[0]).toContain(EXPECTED_RECIPIENT);
  });

  it("uses the correct subject format with investment amount", async () => {
    await sendApplicationConfirmationEmail(SAMPLE_APP);

    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as {
      subject: string;
    };
    expect(body.subject).toBe(EXPECTED_SUBJECT);
  });

  it("returns true when Resend succeeds", async () => {
    const result = await sendApplicationConfirmationEmail(SAMPLE_APP);
    expect(result).toBe(true);
  });

  it("calls the Resend API endpoint", async () => {
    await sendApplicationConfirmationEmail(SAMPLE_APP);

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
  });
});

// ---------------------------------------------------------------------------
// Tests — all providers fail
// ---------------------------------------------------------------------------

describe("sendApplicationConfirmationEmail() — all providers fail", () => {
  beforeEach(() => {
    mockFetch.mockClear();
    clearProviderEnv();
  });

  afterEach(clearProviderEnv);

  it("returns false when no provider env vars are set", async () => {
    const result = await sendApplicationConfirmationEmail(SAMPLE_APP);
    expect(result).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("returns false when Brevo API returns an error and Resend is absent", async () => {
    mockFetchFailure();
    process.env.BREVO_API_KEY = "brevo-test-key";

    const result = await sendApplicationConfirmationEmail(SAMPLE_APP);
    expect(result).toBe(false);
  });

  it("returns false when Resend returns an error and Brevo is absent", async () => {
    mockFetchFailure();
    process.env.RESEND_API_KEY = "re_test_key";

    const result = await sendApplicationConfirmationEmail(SAMPLE_APP);
    expect(result).toBe(false);
  });

  it("returns false when both Brevo API and Resend fail", async () => {
    mockFetchFailure();
    process.env.BREVO_API_KEY = "brevo-test-key";
    process.env.RESEND_API_KEY = "re_test_key";

    const result = await sendApplicationConfirmationEmail(SAMPLE_APP);
    expect(result).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Tests — Brevo network error falls through to Resend
// ---------------------------------------------------------------------------

describe("sendApplicationConfirmationEmail() — Brevo network error falls through to Resend", () => {
  beforeEach(() => {
    mockFetch.mockClear();
    clearProviderEnv();
    process.env.BREVO_API_KEY = "brevo-test-key";
    process.env.RESEND_API_KEY = "re_test_key";
  });

  afterEach(clearProviderEnv);

  it("calls Resend when Brevo fetch throws a network error", async () => {
    mockFetch
      .mockRejectedValueOnce(new Error("network error"))
      .mockResolvedValueOnce({ ok: true, text: async () => "" });

    const result = await sendApplicationConfirmationEmail(SAMPLE_APP);

    expect(result).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    const [resendUrl] = mockFetch.mock.calls[1] as [string, RequestInit];
    expect(resendUrl).toBe("https://api.resend.com/emails");
  });

  it("returns false when Brevo throws and Resend also fails", async () => {
    mockFetch
      .mockRejectedValueOnce(new Error("network error"))
      .mockResolvedValueOnce({ ok: false, status: 500, text: async () => "error" });

    const result = await sendApplicationConfirmationEmail(SAMPLE_APP);

    expect(result).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
