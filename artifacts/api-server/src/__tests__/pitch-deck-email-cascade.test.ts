import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

vi.mock("../lib/logger", () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

vi.mock("../oauth-service", () => ({
  gmailOAuthService: { getValidAccessToken: vi.fn().mockResolvedValue(null) },
}));

import {
  sendPitchDeckAccessGrantedEmail,
  sendPitchDeckRequestNotificationEmail,
} from "../email-service";

const REQUEST = {
  name: "Jane Investor",
  email: "jane@example.com",
  company: "Example Capital",
  message: "Please grant access",
};

const ACCESS = {
  to: "jane@example.com",
  name: "Jane Investor",
  accessUrl: "https://example.com/pitch-deck?token=test",
  expiryDate: "10 September 2026",
};

function clearProviderEnv() {
  delete process.env.BREVO_SMTP_USER;
  delete process.env.BREVO_SMTP_KEY;
  delete process.env.BREVO_API_KEY;
  delete process.env.RESEND_API_KEY;
}

function response(ok: boolean, status = ok ? 200 : 500) {
  return { ok, status, text: async () => (ok ? "" : "provider error") };
}

beforeEach(() => {
  clearProviderEnv();
  mockFetch.mockReset();
});

afterEach(clearProviderEnv);

describe.each([
  {
    name: "sendPitchDeckRequestNotificationEmail",
    send: () => sendPitchDeckRequestNotificationEmail(REQUEST),
    recipient: "dp@spartancapital.com.au",
    subject: `New Pitch Deck Access Request — ${REQUEST.name}`,
  },
  {
    name: "sendPitchDeckAccessGrantedEmail",
    send: () => sendPitchDeckAccessGrantedEmail(ACCESS),
    recipient: ACCESS.to,
    subject: "Your Exclusive Access to the VTNAM Sports Investor Pitch Deck",
  },
])("$name provider cascade", ({ send, recipient, subject }) => {
  it("uses any non-empty Brevo API key and returns true on success", async () => {
    process.env.BREVO_API_KEY = "key-without-xkeysib-prefix";
    mockFetch.mockResolvedValue(response(true));

    await expect(send()).resolves.toBe(true);
    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect((init.headers as Record<string, string>)["api-key"]).toBe("key-without-xkeysib-prefix");
    const body = JSON.parse(init.body as string);
    expect(body.subject).toBe(subject);
    expect(body.to[0].email).toBe(recipient);
  });

  it("uses Resend when Brevo is unavailable and returns true", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    mockFetch.mockResolvedValue(response(true));

    await expect(send()).resolves.toBe(true);
    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    const body = JSON.parse(init.body as string);
    expect(body.subject).toBe(subject);
    expect(body.to[0]).toContain(recipient);
  });

  it("falls through from a failed Brevo response to Resend", async () => {
    process.env.BREVO_API_KEY = "brevo-key";
    process.env.RESEND_API_KEY = "re_test_key";
    mockFetch.mockResolvedValueOnce(response(false)).mockResolvedValueOnce(response(true));

    await expect(send()).resolves.toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[1][0]).toBe("https://api.resend.com/emails");
  });

  it("returns false when all configured providers fail", async () => {
    process.env.BREVO_API_KEY = "brevo-key";
    process.env.RESEND_API_KEY = "re_test_key";
    mockFetch.mockResolvedValue(response(false));

    await expect(send()).resolves.toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});