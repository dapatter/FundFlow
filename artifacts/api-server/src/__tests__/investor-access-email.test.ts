/**
 * Tests confirming that sendInvestorAccessEmail reaches the investor
 * reliably across the 4-provider cascade:
 *   1. Brevo HTTP API  (any non-empty BREVO_API_KEY)
 *   2. Brevo SMTP      (BREVO_SMTP_USER + BREVO_SMTP_KEY)
 *   3. Resend          (RESEND_API_KEY)
 *   4. Gmail OAuth     (gmailOAuthService.getValidAccessToken)
 *
 * Strategy:
 *  - Stub global `fetch` so no real HTTP calls are made.
 *  - Mock nodemailer so no real SMTP connections are opened.
 *  - Mock `gmailOAuthService` so no real OAuth is attempted.
 *  - Use mockFetch.mockReset() in every beforeEach to prevent once-queue bleed-through.
 *  - Each describe configures only the provider(s) relevant to that path.
 *  - Network-error tests verify the cascade continues after each provider throws.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ---------------------------------------------------------------------------
// Stub global fetch BEFORE any module is imported.
// ---------------------------------------------------------------------------
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

// ---------------------------------------------------------------------------
// Mock nodemailer — sendViaBrevoSmtp uses the static import.
// vi.hoisted() ensures these are initialised before vi.mock() factories run.
// ---------------------------------------------------------------------------
const { mockSendMail, mockCreateTransport } = vi.hoisted(() => {
  const mockSendMail = vi.fn();
  const mockCreateTransport = vi.fn(() => ({ sendMail: mockSendMail }));
  return { mockSendMail, mockCreateTransport };
});
vi.mock("nodemailer", () => ({
  default: { createTransport: mockCreateTransport },
}));

// Stub logger so test output stays clean.
vi.mock("../lib/logger", () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

// Stub gmail oauth so no real token exchange happens.
const mockGetValidAccessToken = vi.fn<() => Promise<string | null>>();
vi.mock("../oauth-service", () => ({
  gmailOAuthService: {
    getValidAccessToken: () => mockGetValidAccessToken(),
  },
}));

// Import AFTER mocks are registered.
import { sendEtherealInvestorAccessEmail, sendInvestorAccessEmail } from "../email-service";

// ---------------------------------------------------------------------------
// Shared constants
// ---------------------------------------------------------------------------
const SAMPLE_OPTS = {
  to: "investor@example.com",
  name: "John Smith",
  accessUrl: "https://example.com/pitch-deck?token=abc123",
  expiryDate: "31 December 2026",
};

const EXPECTED_RECIPIENT   = SAMPLE_OPTS.to;
const EXPECTED_SUBJECT     = "Your Exclusive Access to the VTNAM Sports Investor Pitch Deck";
const BREVO_API_URL        = "https://api.brevo.com/v3/smtp/email";
const RESEND_API_URL       = "https://api.resend.com/emails";
const GMAIL_API_URL        = "https://www.googleapis.com/gmail/v1/users/me/messages/send";
const ETHEREAL_SUBJECT     = "Your Exclusive Access to the Ethereal.AI Investor Pitch Deck";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function clearProviderEnv() {
  delete process.env.BREVO_API_KEY;
  delete process.env.BREVO_SMTP_USER;
  delete process.env.BREVO_SMTP_KEY;
  delete process.env.RESEND_API_KEY;
}

function smtpSuccess() {
  mockSendMail.mockResolvedValue({ messageId: "smtp-test-id" });
}

function smtpFailure() {
  mockSendMail.mockRejectedValue(new Error("SMTP connection refused"));
}

function fetchOk(url?: string) {
  return { ok: true, status: 200, text: async () => "", json: async () => ({}) };
}

function fetchErr() {
  return { ok: false, status: 403, text: async () => "unauthorized", json: async () => ({}) };
}

// Reset everything between tests to prevent state bleed.
beforeEach(() => {
  mockFetch.mockReset();
  mockSendMail.mockReset();
  mockCreateTransport.mockClear();
  mockGetValidAccessToken.mockResolvedValue(null);
  clearProviderEnv();
});

afterEach(clearProviderEnv);

// ===========================================================================
// 1. Brevo HTTP API path
// ===========================================================================
describe("sendInvestorAccessEmail() — Brevo HTTP API path", () => {
  beforeEach(() => {
    process.env.BREVO_API_KEY = "xkeysib-test-key";
    mockFetch.mockResolvedValue(fetchOk());
  });

  it("calls the Brevo API endpoint", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(BREVO_API_URL);
  });

  it("sends to the correct investor recipient", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as {
      to: { email: string; name: string }[];
    };
    expect(body.to[0].email).toBe(EXPECTED_RECIPIENT);
    expect(body.to[0].name).toBe(SAMPLE_OPTS.name);
  });

  it("uses the correct subject line", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as { subject: string };
    expect(body.subject).toBe(EXPECTED_SUBJECT);
  });

  it("returns true when Brevo API succeeds", async () => {
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(true);
  });

  it("does not attempt SMTP or Resend when Brevo API succeeds", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(mockFetch).toHaveBeenCalledOnce();
    expect(mockSendMail).not.toHaveBeenCalled();
  });

  it("returns false and falls through when Brevo API returns an HTTP error", async () => {
    // No fallback providers → should return false
    mockFetch.mockResolvedValue(fetchErr());
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(false);
  });

  it("uses Brevo when BREVO_API_KEY has a non-xkeysib format", async () => {
    process.env.BREVO_API_KEY = "other-format-key";
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(true);
    expect(mockFetch).toHaveBeenCalledOnce();
    expect(mockFetch.mock.calls[0][0]).toBe("https://api.brevo.com/v3/smtp/email");
  });
});

// ===========================================================================
// 2. Brevo SMTP path (API key absent)
// ===========================================================================
describe("sendInvestorAccessEmail() — Brevo SMTP path", () => {
  beforeEach(() => {
    // No BREVO_API_KEY so cascade falls through to SMTP
    process.env.BREVO_SMTP_USER = "smtp-user@example.com";
    process.env.BREVO_SMTP_KEY  = "smtp-password";
    smtpSuccess();
  });

  it("creates an SMTP transport with Brevo relay settings", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(mockCreateTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: "smtp-relay.brevo.com", port: 587 }),
    );
  });

  it("sends to the correct investor recipient via SMTP", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(mockSendMail).toHaveBeenCalledOnce();
    const mail = mockSendMail.mock.calls[0][0] as { to: string; subject: string };
    expect(mail.to).toContain(EXPECTED_RECIPIENT);
  });

  it("uses the correct subject line via SMTP", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    const mail = mockSendMail.mock.calls[0][0] as { subject: string };
    expect(mail.subject).toBe(EXPECTED_SUBJECT);
  });

  it("returns true when SMTP succeeds", async () => {
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(true);
  });

  it("does not attempt fetch providers when SMTP succeeds", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(mockFetch).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 3. Resend path (API key and SMTP both absent)
// ===========================================================================
describe("sendInvestorAccessEmail() — Resend path", () => {
  beforeEach(() => {
    process.env.RESEND_API_KEY = "re_test_key";
    mockFetch.mockResolvedValue(fetchOk());
  });

  it("calls the Resend API endpoint", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(RESEND_API_URL);
  });

  it("sends to the correct investor recipient via Resend", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as { to: string[] };
    expect(body.to[0]).toContain(EXPECTED_RECIPIENT);
  });

  it("uses the correct subject line via Resend", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as { subject: string };
    expect(body.subject).toBe(EXPECTED_SUBJECT);
  });

  it("returns true when Resend succeeds", async () => {
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(true);
  });

  it("does not call Brevo API when only Resend key is present", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(mockFetch).toHaveBeenCalledOnce();
    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(RESEND_API_URL);
  });
});

// ===========================================================================
// 4. Gmail OAuth path (all other providers absent)
// ===========================================================================
describe("sendInvestorAccessEmail() — Gmail OAuth path", () => {
  beforeEach(() => {
    mockGetValidAccessToken.mockResolvedValue("gmail-access-token");
    mockFetch.mockResolvedValue(fetchOk());
  });

  it("calls the Gmail API endpoint", async () => {
    await sendInvestorAccessEmail(SAMPLE_OPTS);
    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(GMAIL_API_URL);
  });

  it("returns true when Gmail succeeds", async () => {
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(true);
  });

  it("returns false when Gmail API returns an HTTP error", async () => {
    mockFetch.mockResolvedValue(fetchErr());
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(false);
  });

  it("returns false when Gmail token is absent and no other providers are set", async () => {
    mockGetValidAccessToken.mockResolvedValue(null);
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 5. All providers fail
// ===========================================================================
describe("sendInvestorAccessEmail() — all providers fail", () => {
  it("returns false when no provider env vars are set and no Gmail token", async () => {
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockSendMail).not.toHaveBeenCalled();
  });

  it("returns false when Brevo API returns HTTP error and no fallback providers", async () => {
    process.env.BREVO_API_KEY = "xkeysib-test-key";
    mockFetch.mockResolvedValue(fetchErr());
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(false);
  });

  it("returns false when SMTP throws and no further providers are set", async () => {
    process.env.BREVO_SMTP_USER = "smtp-user@example.com";
    process.env.BREVO_SMTP_KEY  = "smtp-password";
    smtpFailure();
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(false);
  });

  it("returns false when Resend returns HTTP error and no further providers are set", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    mockFetch.mockResolvedValue(fetchErr());
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(false);
  });

  it("returns false when all four providers fail", async () => {
    process.env.BREVO_API_KEY   = "xkeysib-test-key";
    process.env.BREVO_SMTP_USER = "smtp-user@example.com";
    process.env.BREVO_SMTP_KEY  = "smtp-password";
    process.env.RESEND_API_KEY  = "re_test_key";
    mockGetValidAccessToken.mockResolvedValue("gmail-access-token");
    // All fetch calls fail, SMTP throws
    mockFetch.mockResolvedValue(fetchErr());
    smtpFailure();
    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);
    expect(result).toBe(false);
  });
});

// ===========================================================================
// 6. Network-error cascade — each provider catches its own throw and continues
// ===========================================================================
describe("sendInvestorAccessEmail() — network errors fall through the cascade", () => {
  it("falls through to SMTP when Brevo API fetch throws a network error", async () => {
    process.env.BREVO_API_KEY   = "xkeysib-test-key";
    process.env.BREVO_SMTP_USER = "smtp-user@example.com";
    process.env.BREVO_SMTP_KEY  = "smtp-password";
    mockFetch.mockRejectedValue(new Error("network error"));
    smtpSuccess();

    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);

    expect(result).toBe(true);
    expect(mockSendMail).toHaveBeenCalledOnce();
  });

  it("falls through to Resend when both Brevo API and SMTP fail", async () => {
    process.env.BREVO_API_KEY   = "xkeysib-test-key";
    process.env.BREVO_SMTP_USER = "smtp-user@example.com";
    process.env.BREVO_SMTP_KEY  = "smtp-password";
    process.env.RESEND_API_KEY  = "re_test_key";
    mockFetch.mockRejectedValueOnce(new Error("network error")) // Brevo API throws
              .mockResolvedValueOnce(fetchOk());               // Resend succeeds
    smtpFailure();

    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);

    expect(result).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    const [resendUrl] = mockFetch.mock.calls[1] as [string, RequestInit];
    expect(resendUrl).toBe(RESEND_API_URL);
  });

  it("falls through to Gmail when Brevo API, SMTP, and Resend all fail", async () => {
    process.env.BREVO_API_KEY   = "xkeysib-test-key";
    process.env.BREVO_SMTP_USER = "smtp-user@example.com";
    process.env.BREVO_SMTP_KEY  = "smtp-password";
    process.env.RESEND_API_KEY  = "re_test_key";
    mockGetValidAccessToken.mockResolvedValue("gmail-access-token");
    mockFetch
      .mockRejectedValueOnce(new Error("network error")) // Brevo API throws
      .mockRejectedValueOnce(new Error("network error")) // Resend throws
      .mockResolvedValueOnce(fetchOk());                 // Gmail succeeds
    smtpFailure();

    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);

    expect(result).toBe(true);
    // Brevo API + Resend + Gmail = 3 fetch calls
    expect(mockFetch).toHaveBeenCalledTimes(3);
    const [gmailUrl] = mockFetch.mock.calls[2] as [string, RequestInit];
    expect(gmailUrl).toBe(GMAIL_API_URL);
  });

  it("returns false when Brevo API throws and Resend returns HTTP error", async () => {
    process.env.BREVO_API_KEY  = "xkeysib-test-key";
    process.env.RESEND_API_KEY = "re_test_key";
    mockFetch
      .mockRejectedValueOnce(new Error("network error")) // Brevo API throws
      .mockResolvedValueOnce(fetchErr());                // Resend fails

    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);

    expect(result).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("returns false when Resend fetch throws and no Gmail token is set", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    mockFetch.mockRejectedValue(new Error("network error"));

    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);

    expect(result).toBe(false);
  });

  it("returns false when Gmail fetch throws (cascade exhausted)", async () => {
    mockGetValidAccessToken.mockResolvedValue("gmail-access-token");
    mockFetch.mockRejectedValue(new Error("network error"));

    const result = await sendInvestorAccessEmail(SAMPLE_OPTS);

    expect(result).toBe(false);
  });
});

// ===========================================================================
// 7. Ethereal.AI investor access cascade
// ===========================================================================
describe("sendEtherealInvestorAccessEmail()", () => {
  it("uses the Brevo API endpoint with the correct recipient and subject", async () => {
    process.env.BREVO_API_KEY = "xkeysib-test-key";
    mockFetch.mockResolvedValue(fetchOk());

    const result = await sendEtherealInvestorAccessEmail(SAMPLE_OPTS);

    expect(result).toBe(true);
    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, request] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(request.body as string) as {
      to: { email: string; name: string }[];
      subject: string;
    };
    expect(url).toBe(BREVO_API_URL);
    expect(body.to).toEqual([{ email: EXPECTED_RECIPIENT, name: SAMPLE_OPTS.name }]);
    expect(body.subject).toBe(ETHEREAL_SUBJECT);
  });

  it("uses the Resend endpoint with the correct recipient and subject", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    mockFetch.mockResolvedValue(fetchOk());

    const result = await sendEtherealInvestorAccessEmail(SAMPLE_OPTS);

    expect(result).toBe(true);
    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, request] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(request.body as string) as { to: string[]; subject: string };
    expect(url).toBe(RESEND_API_URL);
    expect(body.to).toEqual([`${SAMPLE_OPTS.name} <${EXPECTED_RECIPIENT}>`]);
    expect(body.subject).toBe(ETHEREAL_SUBJECT);
  });

  it("returns false after every configured provider fails", async () => {
    process.env.BREVO_API_KEY = "xkeysib-test-key";
    process.env.BREVO_SMTP_USER = "smtp-user@example.com";
    process.env.BREVO_SMTP_KEY = "smtp-password";
    process.env.RESEND_API_KEY = "re_test_key";
    mockGetValidAccessToken.mockResolvedValue("gmail-access-token");
    mockFetch.mockResolvedValue(fetchErr());
    smtpFailure();

    const result = await sendEtherealInvestorAccessEmail(SAMPLE_OPTS);

    expect(result).toBe(false);
    expect(mockSendMail).toHaveBeenCalledOnce();
    expect(mockFetch.mock.calls.map(([url]) => url)).toEqual([
      BREVO_API_URL,
      RESEND_API_URL,
      GMAIL_API_URL,
    ]);
  });
});
