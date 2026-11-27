/**
 * Tests confirming that sendEnquiryNotificationEmail reaches the admin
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
import { sendEnquiryNotificationEmail } from "../email-service";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const SAMPLE_ENQUIRY = {
  name: "John Smith",
  email: "john@example.com",
  phone: "+61400111222",
  investmentAmount: "$500,000+",
  message: "Interested in the opportunity.",
  country: "Australia",
  city: "Sydney",
};

const EXPECTED_RECIPIENT = "dp@spartancapital.com.au";
const EXPECTED_SUBJECT = `New Spartan Capital Investor Enquiry — ${SAMPLE_ENQUIRY.name} (${SAMPLE_ENQUIRY.investmentAmount})`;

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

describe("sendEnquiryNotificationEmail() — Brevo API path", () => {
  beforeEach(() => {
    mockFetch.mockClear();
    clearProviderEnv();
    mockFetchSuccess();
    process.env.BREVO_API_KEY = "brevo-test-key";
  });

  afterEach(clearProviderEnv);

  it("sends to the correct admin recipient", async () => {
    await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);

    expect(mockFetch).toHaveBeenCalledOnce();
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as {
      to: { email: string }[];
    };
    expect(body.to[0].email).toBe(EXPECTED_RECIPIENT);
  });

  it("uses the correct subject format with name and investment amount", async () => {
    await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);

    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as {
      subject: string;
    };
    expect(body.subject).toBe(EXPECTED_SUBJECT);
  });

  it.each([
    ["spartan", "Spartan Capital", "Spartan Capital Investor Platform"],
    ["vtnam", "VTNAM Sports", "VTNAM Sports via Spartan Capital"],
    ["ethereal", "Ethereal.AI", "Ethereal.AI via Spartan Capital"],
  ] as const)("brands %s enquiries for the correct opportunity", async (opportunity, displayName, senderName) => {
    await sendEnquiryNotificationEmail({ ...SAMPLE_ENQUIRY, opportunity });

    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as {
      sender: { name: string };
      subject: string;
      htmlContent: string;
    };
    expect(body.sender.name).toBe(senderName);
    expect(body.subject).toContain(displayName);
    expect(body.htmlContent).toContain(displayName);
  });

  it("returns true when Brevo API succeeds", async () => {
    const result = await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);
    expect(result).toBe(true);
  });

  it("calls the Brevo API endpoint", async () => {
    await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
  });
});

// ---------------------------------------------------------------------------
// Tests — Resend path (Brevo API key absent)
// ---------------------------------------------------------------------------

describe("sendEnquiryNotificationEmail() — Resend path", () => {
  beforeEach(() => {
    mockFetch.mockClear();
    clearProviderEnv();
    mockFetchSuccess();
    process.env.RESEND_API_KEY = "re_test_key";
  });

  afterEach(clearProviderEnv);

  it("sends to the correct admin recipient", async () => {
    await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);

    expect(mockFetch).toHaveBeenCalledOnce();
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as {
      to: string[];
    };
    expect(body.to[0]).toBe(EXPECTED_RECIPIENT);
  });

  it("uses the correct subject format with name and investment amount", async () => {
    await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);

    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string) as {
      subject: string;
    };
    expect(body.subject).toBe(EXPECTED_SUBJECT);
  });

  it("returns true when Resend succeeds", async () => {
    const result = await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);
    expect(result).toBe(true);
  });

  it("calls the Resend API endpoint", async () => {
    await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
  });
});

// ---------------------------------------------------------------------------
// Tests — all providers fail
// ---------------------------------------------------------------------------

describe("sendEnquiryNotificationEmail() — all providers fail", () => {
  beforeEach(() => {
    mockFetch.mockClear();
    clearProviderEnv();
  });

  afterEach(clearProviderEnv);

  it("returns false when no provider env vars are set", async () => {
    const result = await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);
    expect(result).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("returns false when Brevo API returns an error and Resend is absent", async () => {
    mockFetchFailure();
    process.env.BREVO_API_KEY = "brevo-test-key";

    const result = await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);
    expect(result).toBe(false);
  });

  it("returns false when Resend returns an error and Brevo is absent", async () => {
    mockFetchFailure();
    process.env.RESEND_API_KEY = "re_test_key";

    const result = await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);
    expect(result).toBe(false);
  });

  it("returns false when both Brevo API and Resend fail", async () => {
    mockFetchFailure();
    process.env.BREVO_API_KEY = "brevo-test-key";
    process.env.RESEND_API_KEY = "re_test_key";

    const result = await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);
    expect(result).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Tests — Brevo network error falls through to Resend
// ---------------------------------------------------------------------------

describe("sendEnquiryNotificationEmail() — Brevo network error falls through to Resend", () => {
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

    const result = await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);

    expect(result).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    const [resendUrl] = mockFetch.mock.calls[1] as [string, RequestInit];
    expect(resendUrl).toBe("https://api.resend.com/emails");
  });

  it("returns false when Brevo throws and Resend also fails", async () => {
    mockFetch
      .mockRejectedValueOnce(new Error("network error"))
      .mockResolvedValueOnce({ ok: false, status: 500, text: async () => "error" });

    const result = await sendEnquiryNotificationEmail(SAMPLE_ENQUIRY);

    expect(result).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
