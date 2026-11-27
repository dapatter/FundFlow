import nodemailer from "nodemailer";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { logger } from "./lib/logger";
import { gmailOAuthService } from "./oauth-service";

export const DEFAULT_SENDER_EMAIL = "dp@spartancapital.com.au";
export const DEFAULT_SENDER_NAME = "Spartan Capital Management";
const ADMIN_EMAILS = "dp@spartancapital.com.au, patterson.darren@gmail.com";
const ADMIN_PORTAL_URL = "https://spartancapital.com.au/crm";
const VTNAM_SENDER_NAME = "VTNAM Sports via Spartan Capital";
const ETHEREAL_SENDER_NAME = "Ethereal.AI via Spartan Capital";
const ETHEREAL_NDA_FILENAME = "Ethereal_AI_Mutual_NDA_Deed_Australia.docx";
const ETHEREAL_NDA_PATH = path.join(__dirname, "../assets/ethereal", ETHEREAL_NDA_FILENAME);

export type OpportunityKey = "spartan" | "vtnam" | "ethereal";

const OPPORTUNITY_BRANDS: Record<OpportunityKey, {
  displayName: string;
  eyebrow: string;
  senderName: string;
  accent: string;
  headerBackground: string;
  adminPath: string;
  enquiryCopy: string;
}> = {
  spartan: {
    displayName: "Spartan Capital",
    eyebrow: "Spartan Capital Investor Platform",
    senderName: "Spartan Capital Investor Platform",
    accent: "#c9a96e",
    headerBackground: "linear-gradient(135deg,#1a1a2e 0%,#25203b 100%)",
    adminPath: "/spartan-capital",
    enquiryCopy: "A new investor has submitted a general enquiry through the Spartan Capital investor platform.",
  },
  vtnam: {
    displayName: "VTNAM Sports",
    eyebrow: "VTNAM Sports Investor Opportunity",
    senderName: VTNAM_SENDER_NAME,
    accent: "#c9a96e",
    headerBackground: "linear-gradient(135deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%)",
    adminPath: "/vtnam-sports",
    enquiryCopy: "A new investor has expressed interest in the VTNAM Sports investment opportunity.",
  },
  ethereal: {
    displayName: "Ethereal.AI",
    eyebrow: "Ethereal.AI Investor Opportunity",
    senderName: ETHEREAL_SENDER_NAME,
    accent: "#4a9eff",
    headerBackground: "linear-gradient(135deg,#0a1628 0%,#0f2040 100%)",
    adminPath: "/ethereal-ai",
    enquiryCopy: "A new investor has expressed interest in the Ethereal.AI investment opportunity.",
  },
};

/** Returns any non-empty configured Brevo REST API key. */
function getBrevoApiKey(): string | null {
  const apiKey = (process.env.BREVO_API_KEY ?? "").trim();
  return apiKey || null;
}

export function getSenderConfig(): { email: string; name: string } {
  return {
    email: process.env.SENDER_EMAIL ?? DEFAULT_SENDER_EMAIL,
    name: process.env.SENDER_NAME ?? DEFAULT_SENDER_NAME,
  };
}

export function checkBrevoConfig(): {
  senderEmail: string;
  senderName: string;
  usingDefaults: { email: boolean; name: boolean };
} {
  const { email, name } = getSenderConfig();
  return {
    senderEmail: email,
    senderName: name,
    usingDefaults: {
      email: !process.env.SENDER_EMAIL,
      name: !process.env.SENDER_NAME,
    },
  };
}

function buildEmailHtml(opts: { name: string; accessUrl: string; expiryDate: string }): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #333;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">
        <tr>
          <td style="background:linear-gradient(135deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%);padding:40px 40px 30px;text-align:center;">
            <div style="font-size:11px;letter-spacing:4px;color:#c9a96e;text-transform:uppercase;margin-bottom:12px;">Spartan Capital Management</div>
            <div style="font-size:28px;font-weight:700;color:#fff;margin-bottom:8px;">Investor Access Granted</div>
            <div style="width:60px;height:2px;background:#c9a96e;margin:0 auto;"></div>
          </td>
        </tr>
        <tr>
          <td style="padding:40px;">
            <p style="color:#ccc;font-size:16px;line-height:1.6;margin:0 0 20px;">Dear ${opts.name},</p>
            <p style="color:#ccc;font-size:15px;line-height:1.6;margin:0 0 24px;">
              Your request to access the <strong style="color:#fff;">VTNAM Sports Management – Padel Tennis Expansion</strong> pitch deck has been approved.
            </p>
            <p style="color:#ccc;font-size:15px;line-height:1.6;margin:0 0 32px;">
              Your exclusive investor access link is below. This link is personal to you — please do not share it.
            </p>
            <div style="text-align:center;margin:0 0 32px;">
              <a href="${opts.accessUrl}"
                 style="display:inline-block;background:linear-gradient(135deg,#c9a96e,#b8942a);color:#000;font-family:Arial,sans-serif;font-size:15px;font-weight:700;letter-spacing:1px;text-decoration:none;padding:16px 36px;border-radius:4px;text-transform:uppercase;">
                View Pitch Deck &rarr;
              </a>
            </div>
            <div style="background:#1a1a1a;border:1px solid #2a2a2a;border-left:3px solid #c9a96e;border-radius:4px;padding:16px 20px;margin:0 0 24px;">
              <div style="font-size:11px;color:#888;letter-spacing:2px;text-transform:uppercase;margin-bottom:8px;">Your Access Link</div>
              <div style="font-size:12px;color:#c9a96e;word-break:break-all;font-family:monospace;">${opts.accessUrl}</div>
            </div>
            <p style="color:#888;font-size:13px;line-height:1.6;margin:0 0 8px;">
              &#8987; This link expires on <strong style="color:#ccc;">${opts.expiryDate}</strong>.
            </p>
            <p style="color:#888;font-size:13px;line-height:1.6;margin:0;">
              Questions? Reply to this email or contact <a href="mailto:contact@spartancapital.com.au" style="color:#c9a96e;">contact@spartancapital.com.au</a>
            </p>
          </td>
        </tr>
        <tr>
          <td style="background:#0a0a0a;padding:20px 40px;border-top:1px solid #222;text-align:center;">
            <p style="color:#555;font-size:11px;margin:0;">&copy; 2026 Spartan Capital Management Pty Ltd &middot; Confidential &amp; Proprietary</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// ── 1. Brevo SMTP (primary) ────────────────────────────────────────────────────
// Uses BREVO_SMTP_USER + BREVO_SMTP_KEY. Port 587 (STARTTLS).
// Free tier: 300 emails/day. No extra setup needed if secrets are set.
async function sendViaBrevoSmtp(opts: {
  to: string;
  name: string;
  accessUrl: string;
  expiryDate: string;
}): Promise<boolean> {
  const user = process.env.BREVO_SMTP_USER;
  const pass = process.env.BREVO_SMTP_KEY;
  if (!user || !pass) {
    logger.warn("BREVO_SMTP_USER or BREVO_SMTP_KEY not set — skipping Brevo SMTP");
    return false;
  }

  const { email: senderEmail } = getSenderConfig();
  const senderName = VTNAM_SENDER_NAME;

  const transporter = nodemailer.createTransport({
    host: "smtp-relay.brevo.com",
    port: 587,
    secure: false,
    auth: { user, pass },
  });

  try {
    await transporter.sendMail({
      from: `"${senderName}" <${senderEmail}>`,
      to: `"${opts.name}" <${opts.to}>`,
      subject: "Your Exclusive Access to the VTNAM Sports Investor Pitch Deck",
      html: buildEmailHtml(opts),
    });
    logger.info({ to: opts.to }, "Investor access email sent via Brevo SMTP");
    return true;
  } catch (err) {
    logger.error({ err, to: opts.to }, "Brevo SMTP error");
    return false;
  }
}

// ── 2. Brevo HTTP API (secondary) ─────────────────────────────────────────────
// Requires BREVO_API_KEY secret (separate from SMTP key).
async function sendViaBrevo(opts: {
  to: string;
  name: string;
  accessUrl: string;
  expiryDate: string;
}): Promise<boolean> {
  const apiKey = getBrevoApiKey();
  if (!apiKey) {
    logger.warn("BREVO_API_KEY is not set — skipping Brevo HTTP API");
    return false;
  }

  const { email: senderEmail } = getSenderConfig();
  const senderName = VTNAM_SENDER_NAME;

  try {
    const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: opts.to, name: opts.name }],
        subject: "Your Exclusive Access to the VTNAM Sports Investor Pitch Deck",
        htmlContent: buildEmailHtml(opts),
      }),
    });

    if (!resp.ok) {
      const err = await resp.text();
      logger.error({ err, to: opts.to, status: resp.status }, "Brevo API error");
      return false;
    }

    logger.info({ to: opts.to }, "Investor access email sent via Brevo");
    return true;
  } catch (err) {
    logger.error({ err, to: opts.to }, "Brevo API network error — will try next provider");
    return false;
  }
}

// ── 2. Resend (secondary) ─────────────────────────────────────────────────────
// Uses RESEND_API_KEY. Sender domain must be verified in Resend dashboard.
async function sendViaResend(opts: {
  to: string;
  name: string;
  accessUrl: string;
  expiryDate: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;

  const { email: senderEmail } = getSenderConfig();
  const senderName = VTNAM_SENDER_NAME;

  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `${senderName} <${senderEmail}>`,
        to: [`${opts.name} <${opts.to}>`],
        subject: "Your Exclusive Access to the VTNAM Sports Investor Pitch Deck",
        html: buildEmailHtml(opts),
      }),
    });

    if (!resp.ok) {
      const err = await resp.text();
      logger.error({ err, to: opts.to, status: resp.status }, "Resend error");
      return false;
    }

    logger.info({ to: opts.to }, "Investor access email sent via Resend");
    return true;
  } catch (err) {
    logger.error({ err, to: opts.to }, "Resend network error — will try next provider");
    return false;
  }
}

// ── 3. Gmail API OAuth (fallback) ─────────────────────────────────────────────
// Connect Gmail via Admin → Analytics tab → Connect Gmail button.
async function sendViaGmail(opts: {
  to: string;
  name: string;
  accessUrl: string;
  expiryDate: string;
}): Promise<boolean> {
  const accessToken = await gmailOAuthService.getValidAccessToken();
  if (!accessToken) return false;

  const subject = "Your Exclusive Access to the VTNAM Sports Investor Pitch Deck";
  const html = buildEmailHtml(opts);

  const messageParts = [
    `From: ${VTNAM_SENDER_NAME} <patterson.darren@gmail.com>`,
    `To: ${opts.to}`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: text/html; charset=utf-8`,
    ``,
    html,
  ];
  const encodedMessage = Buffer.from(messageParts.join("\r\n")).toString("base64url");

  try {
    const resp = await fetch("https://www.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: encodedMessage }),
    });

    if (!resp.ok) {
      const err = await resp.text();
      logger.error({ err, to: opts.to }, "Gmail API error");
      return false;
    }

    logger.info({ to: opts.to }, "Investor access email sent via Gmail");
    return true;
  } catch (err) {
    logger.error({ err, to: opts.to }, "Gmail network error — cascade exhausted");
    return false;
  }
}

// ── Admin notification — new share application submitted ──────────────────────
export async function sendApplicationNotificationEmail(app: {
  applicant1Name: string;
  email: string;
  phone: string;
  investmentAmountUsd: number;
  numberOfUnits: number;
  addressCountry: string;
}): Promise<boolean> {
  const ADMIN_EMAIL = "dp@spartancapital.com.au";

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #333;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">
<tr><td style="background:#1a2a1a;padding:24px 40px;border-bottom:1px solid #2a3a2a;">
  <div style="font-size:11px;letter-spacing:3px;color:#34d399;text-transform:uppercase;margin-bottom:8px;">Spartan Capital Management</div>
  <div style="font-size:22px;font-weight:700;color:#fff;">New Share Application Received</div>
</td></tr>
<tr><td style="padding:32px 40px;">
  <table width="100%" cellpadding="6" cellspacing="0">
    <tr><td style="color:#888;font-size:12px;width:40%;">Applicant</td><td style="color:#fff;font-size:14px;font-weight:600;">${app.applicant1Name}</td></tr>
    <tr><td style="color:#888;font-size:12px;">Email</td><td style="color:#34d399;font-size:14px;">${app.email}</td></tr>
    <tr><td style="color:#888;font-size:12px;">Phone</td><td style="color:#fff;font-size:14px;">${app.phone}</td></tr>
    <tr><td style="color:#888;font-size:12px;">Investment Amount</td><td style="color:#34d399;font-size:18px;font-weight:700;">USD $${app.investmentAmountUsd.toLocaleString()}</td></tr>
    <tr><td style="color:#888;font-size:12px;">Units Applied</td><td style="color:#fff;font-size:14px;">${app.numberOfUnits.toLocaleString()} units</td></tr>
    <tr><td style="color:#888;font-size:12px;">Country</td><td style="color:#fff;font-size:14px;">${app.addressCountry}</td></tr>
  </table>
  <div style="margin-top:24px;padding:16px;background:#1a1a1a;border-left:3px solid #34d399;border-radius:4px;">
    <p style="color:#ccc;font-size:13px;margin:0;">Log in to the admin panel to review the full application and follow up with the applicant.</p>
  </div>
</td></tr>
<tr><td style="background:#0a0a0a;padding:16px 40px;border-top:1px solid #222;text-align:center;">
  <p style="color:#555;font-size:11px;margin:0;">&copy; 2026 Spartan Capital Management Pty Ltd</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;

  const subject = `New Share Application — ${app.applicant1Name} (USD $${app.investmentAmountUsd.toLocaleString()})`;

  // SMTP first (BREVO_API_KEY is an SMTP key, not a REST key — go straight to nodemailer)
  const smtpUser = process.env.BREVO_SMTP_USER;
  const smtpPass = process.env.BREVO_SMTP_KEY;
  if (smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({ host: "smtp-relay.brevo.com", port: 587, secure: false, auth: { user: smtpUser, pass: smtpPass } });
    try {
      await transporter.sendMail({
        from: `"Spartan Capital Management" <${DEFAULT_SENDER_EMAIL}>`,
        replyTo: ADMIN_EMAIL,
        to: ADMIN_EMAILS,
        subject,
        html,
      });
      logger.info({ applicant: app.applicant1Name }, "Application notification sent via Brevo SMTP");
      return true;
    } catch (err) {
      logger.error({ err }, "Application notification SMTP error");
    }
  }

  // Fallback: Brevo REST API
  const apiKey = process.env.BREVO_API_KEY || null;
  if (apiKey) {
    try {
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: { name: "Spartan Capital Platform", email: DEFAULT_SENDER_EMAIL },
          to: [{ email: ADMIN_EMAIL, name: "Darren Patterson" }],
          subject,
          htmlContent: html,
        }),
      });
      if (resp.ok) {
        logger.info({ applicant: app.applicant1Name }, "Application notification sent via Brevo API");
        return true;
      }
      logger.error({ err: await resp.text().catch(() => resp.status) }, "Application notification Brevo API error");
    } catch (err) {
      logger.error({ err }, "Application notification Brevo API fetch error");
    }
  }

  // Final fallback: Resend
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: `Spartan Capital Platform <${DEFAULT_SENDER_EMAIL}>`,
          to: [ADMIN_EMAIL],
          subject,
          html,
        }),
      });
      if (resp.ok) {
        logger.info({ applicant: app.applicant1Name }, "Application notification sent via Resend");
        return true;
      }
      logger.error({ err: await resp.text().catch(() => resp.status) }, "Application notification Resend error");
    } catch (err) {
      logger.error({ err }, "Application notification Resend fetch error");
    }
  }

  logger.warn({ applicant: app.applicant1Name }, "Application notification: no working email provider — application still saved to DB");
  return false;
}

// ── Application confirmation — sent to the applicant after they submit ────────
export async function sendApplicationConfirmationEmail(app: {
  applicant1Name: string;
  email: string;
  investmentAmountUsd: number;
  numberOfUnits: number;
}): Promise<boolean> {
  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #333;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">
<tr><td style="background:#1a2a1a;padding:24px 40px;border-bottom:1px solid #2a3a2a;">
  <div style="font-size:11px;letter-spacing:3px;color:#34d399;text-transform:uppercase;margin-bottom:8px;">Spartan Capital Management</div>
  <div style="font-size:22px;font-weight:700;color:#fff;">Application Received</div>
</td></tr>
<tr><td style="padding:32px 40px;">
  <p style="color:#ccc;font-size:15px;margin:0 0 20px;">Dear ${app.applicant1Name},</p>
  <p style="color:#ccc;font-size:14px;margin:0 0 24px;line-height:1.6;">
    Thank you for submitting your application to invest in <strong style="color:#fff;">VTNAM Sports Management LLC</strong> via Spartan Capital Management.
    We have received your application for <strong style="color:#34d399;">USD $${app.investmentAmountUsd.toLocaleString()}</strong>
    (${app.numberOfUnits.toLocaleString()} units) and will be in touch within 2 business days.
  </p>
  <div style="background:#1a1a1a;border-left:3px solid #34d399;border-radius:4px;padding:16px 20px;margin-bottom:24px;">
    <p style="color:#aaa;font-size:13px;margin:0 0 12px;font-weight:600;">Next steps:</p>
    <ol style="color:#ccc;font-size:13px;margin:0;padding-left:20px;line-height:1.8;">
      <li>Transfer funds to the Wise bank account provided on the application form</li>
      <li>Email your bank remittance slip to <a href="mailto:contact@spartancapital.com.au" style="color:#34d399;">contact@spartancapital.com.au</a></li>
      <li>Darren Patterson will contact you to finalise the onboarding process</li>
    </ol>
  </div>
  <p style="color:#888;font-size:12px;margin:0;line-height:1.6;">
    If you have any questions in the meantime, please contact Darren Patterson directly at
    <a href="mailto:contact@spartancapital.com.au" style="color:#34d399;">contact@spartancapital.com.au</a> or
    <a href="https://wa.me/61427534959" style="color:#34d399;">+61 427 534 959 (WhatsApp)</a>.
  </p>
</td></tr>
<tr><td style="background:#0a0a0a;padding:16px 40px;border-top:1px solid #222;text-align:center;">
  <p style="color:#555;font-size:11px;margin:0;">Spartan Capital Management Pty Ltd &middot; AFSL 514394 &middot; ACN 626 331 217</p>
  <p style="color:#555;font-size:11px;margin:4px 0 0;">This offer is available to Wholesale/Sophisticated Investors only under the Corporations Act 2001 (Cth).</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;

  const subject = `Application Received — VTNAM Sports Management LLC (USD $${app.investmentAmountUsd.toLocaleString()})`;

  // Brevo REST API (any non-empty BREVO_API_KEY)
  const apiKey = process.env.BREVO_API_KEY || null;
  if (apiKey) {
    try {
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: { name: "Spartan Capital Management", email: DEFAULT_SENDER_EMAIL },
          to: [{ email: app.email, name: app.applicant1Name }],
          replyTo: { email: DEFAULT_SENDER_EMAIL, name: "Darren Patterson" },
          subject,
          htmlContent: html,
        }),
      });
      if (resp.ok) {
        logger.info({ applicant: app.applicant1Name, to: app.email }, "Application confirmation sent via Brevo API");
        return true;
      }
      logger.error({ err: await resp.text().catch(() => resp.status) }, "Application confirmation Brevo API error");
    } catch (err) {
      logger.error({ err }, "Application confirmation Brevo API fetch error");
    }
  }

  // Brevo SMTP fallback
  const user = process.env.BREVO_SMTP_USER;
  const pass = process.env.BREVO_SMTP_KEY;
  if (user && pass) {
    const nodemailer = (await import("nodemailer")).default;
    const transporter = nodemailer.createTransport({ host: "smtp-relay.brevo.com", port: 587, secure: false, auth: { user, pass } });
    try {
      await transporter.sendMail({
        from: `"Spartan Capital Management" <${DEFAULT_SENDER_EMAIL}>`,
        to: app.email,
        replyTo: DEFAULT_SENDER_EMAIL,
        subject,
        html,
      });
      logger.info({ applicant: app.applicant1Name, to: app.email }, "Application confirmation sent via Brevo SMTP");
      return true;
    } catch (err) {
      logger.error({ err }, "Application confirmation SMTP error");
    }
  }

  // Final fallback: Resend
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: `Spartan Capital Management <${DEFAULT_SENDER_EMAIL}>`,
          to: [`${app.applicant1Name} <${app.email}>`],
          subject,
          html,
        }),
      });
      if (resp.ok) {
        logger.info({ applicant: app.applicant1Name, to: app.email }, "Application confirmation sent via Resend");
        return true;
      }
      logger.error({ err: await resp.text().catch(() => resp.status) }, "Application confirmation Resend error");
    } catch (err) {
      logger.error({ err }, "Application confirmation Resend fetch error");
    }
  }

  logger.warn({ applicant: app.applicant1Name }, "Application confirmation: no working email provider");
  return false;
}

// ── Enquiry notification — someone registered interest on the landing page ─────
export async function sendEnquiryNotificationEmail(enquiry: {
  name: string;
  email: string;
  phone: string;
  investmentAmount: string;
  message?: string | null;
  country?: string | null;
  city?: string | null;
  opportunity?: OpportunityKey;
}): Promise<boolean> {
  const brand = OPPORTUNITY_BRANDS[enquiry.opportunity ?? "spartan"];
  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #333;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">
<tr><td style="background:${brand.headerBackground};padding:24px 40px;border-bottom:1px solid #2a2a3e;">
  <div style="font-size:11px;letter-spacing:3px;color:${brand.accent};text-transform:uppercase;margin-bottom:8px;">${brand.eyebrow}</div>
  <div style="font-size:22px;font-weight:700;color:#fff;">New Investor Enquiry</div>
</td></tr>
<tr><td style="padding:32px 40px;">
  <p style="color:#ccc;font-size:14px;margin:0 0 24px;line-height:1.6;">${brand.enquiryCopy}</p>
  <table width="100%" cellpadding="6" cellspacing="0">
    <tr><td style="color:#888;font-size:12px;width:40%;">Name</td><td style="color:#fff;font-size:14px;font-weight:600;">${enquiry.name}</td></tr>
    <tr><td style="color:#888;font-size:12px;">Email</td><td style="color:${brand.accent};font-size:14px;">${enquiry.email}</td></tr>
    <tr><td style="color:#888;font-size:12px;">Phone</td><td style="color:#fff;font-size:14px;">${enquiry.phone}</td></tr>
    <tr><td style="color:#888;font-size:12px;">Investment Amount</td><td style="color:${brand.accent};font-size:18px;font-weight:700;">${enquiry.investmentAmount}</td></tr>
    ${enquiry.country ? `<tr><td style="color:#888;font-size:12px;">Location</td><td style="color:#fff;font-size:14px;">${enquiry.city ? enquiry.city + ', ' : ''}${enquiry.country}</td></tr>` : ''}
    ${enquiry.message ? `<tr><td style="color:#888;font-size:12px;vertical-align:top;">Message</td><td style="color:#ccc;font-size:14px;">${enquiry.message}</td></tr>` : ''}
  </table>
  <div style="margin-top:24px;padding:16px;background:#1a1a1a;border-left:3px solid ${brand.accent};border-radius:4px;">
    <p style="color:#ccc;font-size:13px;margin:0 0 12px;">Review this ${brand.displayName} enquiry in the central admin portal.</p>
    <a href="${ADMIN_PORTAL_URL}${brand.adminPath}" style="color:${brand.accent};font-size:13px;font-weight:700;text-decoration:none;">Open ${brand.displayName} enquiries &rarr;</a>
  </div>
</td></tr>
<tr><td style="background:#0a0a0a;padding:16px 40px;border-top:1px solid #222;text-align:center;">
  <p style="color:#555;font-size:11px;margin:0;">&copy; 2026 Spartan Capital Management Pty Ltd</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;

  const subject = `New ${brand.displayName} Investor Enquiry — ${enquiry.name} (${enquiry.investmentAmount})`;
  const ADMIN_EMAIL = "dp@spartancapital.com.au";

  // Brevo REST API (any non-empty BREVO_API_KEY)
  const apiKey = process.env.BREVO_API_KEY || null;
  if (apiKey) {
    try {
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: { name: brand.senderName, email: DEFAULT_SENDER_EMAIL },
          to: [{ email: ADMIN_EMAIL, name: "Darren Patterson" }],
          subject,
          htmlContent: html,
        }),
      });
      if (resp.ok) {
        logger.info({ name: enquiry.name }, "Enquiry notification sent via Brevo API");
        return true;
      }
      logger.error({ err: await resp.text().catch(() => resp.status) }, "Enquiry notification Brevo API error");
    } catch (err) {
      logger.error({ err }, "Enquiry notification Brevo API fetch error");
    }
  }

  // Brevo SMTP fallback
  const user = process.env.BREVO_SMTP_USER;
  const pass = process.env.BREVO_SMTP_KEY;
  if (user && pass) {
    const nodemailer = (await import("nodemailer")).default;
    const transporter = nodemailer.createTransport({
      host: "smtp-relay.brevo.com",
      port: 587,
      secure: false,
      auth: { user, pass },
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    try {
      await transporter.sendMail({
        from: `"${brand.senderName}" <${DEFAULT_SENDER_EMAIL}>`,
        replyTo: "dp@spartancapital.com.au",
        to: ADMIN_EMAILS,
        subject,
        html,
      });
      logger.info({ name: enquiry.name }, "Enquiry notification sent via Brevo SMTP");
      return true;
    } catch (err) {
      logger.error({ err }, "Enquiry notification SMTP error");
    }
  } else {
    logger.warn("Enquiry notification: BREVO_SMTP_USER or BREVO_SMTP_KEY not set");
  }

  // Final fallback: Resend
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: `${brand.senderName} <${DEFAULT_SENDER_EMAIL}>`,
          to: [ADMIN_EMAIL],
          subject,
          html,
        }),
      });
      if (resp.ok) {
        logger.info({ name: enquiry.name }, "Enquiry notification sent via Resend");
        return true;
      }
      logger.error({ err: await resp.text().catch(() => resp.status) }, "Enquiry notification Resend error");
    } catch (err) {
      logger.error({ err }, "Enquiry notification Resend fetch error");
    }
  }

  logger.warn({ name: enquiry.name }, "Enquiry notification: no working email provider — enquiry still saved to DB");
  return false;
}

// ── Pitch deck access request — notify admin a new request is waiting ─────────
export async function sendPitchDeckRequestNotificationEmail(req: {
  name: string;
  email: string;
  company?: string | null;
  message?: string | null;
}): Promise<boolean> {
  const ADMIN_EMAIL = "dp@spartancapital.com.au";
  const subject = `New Pitch Deck Access Request — ${req.name}`;

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #333;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">
<tr><td style="background:linear-gradient(135deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%);padding:24px 40px;border-bottom:1px solid #2a2a3e;">
  <div style="font-size:11px;letter-spacing:3px;color:#c9a96e;text-transform:uppercase;margin-bottom:8px;">Spartan Capital Management</div>
  <div style="font-size:22px;font-weight:700;color:#fff;">New Pitch Deck Access Request</div>
</td></tr>
<tr><td style="padding:32px 40px;">
  <p style="color:#ccc;font-size:14px;margin:0 0 24px;line-height:1.6;">
    Someone has requested access to the <strong style="color:#fff;">VTNAM Sports Investor Pitch Deck</strong>. Their request is pending your approval.
  </p>
  <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;">
    <tr style="border-bottom:1px solid #222;"><td style="color:#888;font-size:12px;width:35%;">Name</td><td style="color:#fff;font-size:14px;font-weight:600;">${req.name}</td></tr>
    <tr style="border-bottom:1px solid #222;"><td style="color:#888;font-size:12px;">Email</td><td style="color:#c9a96e;font-size:14px;">${req.email}</td></tr>
    ${req.company ? `<tr style="border-bottom:1px solid #222;"><td style="color:#888;font-size:12px;">Company</td><td style="color:#fff;font-size:14px;">${req.company}</td></tr>` : ""}
    ${req.message ? `<tr><td style="color:#888;font-size:12px;vertical-align:top;padding-top:12px;">Message</td><td style="color:#ccc;font-size:14px;padding-top:12px;">${req.message}</td></tr>` : ""}
  </table>
  <div style="text-align:center;margin:32px 0 8px;">
    <a href="${ADMIN_PORTAL_URL}/vtnam-sports"
       style="display:inline-block;background:linear-gradient(135deg,#c9a96e,#b8942a);color:#000;font-family:Arial,sans-serif;font-size:14px;font-weight:700;letter-spacing:1px;text-decoration:none;padding:14px 32px;border-radius:4px;text-transform:uppercase;">
      Review &amp; Approve in Admin Portal &rarr;
    </a>
  </div>
</td></tr>
<tr><td style="background:#0a0a0a;padding:16px 40px;border-top:1px solid #222;text-align:center;">
  <p style="color:#555;font-size:11px;margin:0;">&copy; 2026 Spartan Capital Management Pty Ltd</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;

  logger.info({ name: req.name, email: req.email }, "Pitch deck request notification: attempting delivery");

  // Try Brevo SMTP (primary for this server environment)
  const user = process.env.BREVO_SMTP_USER;
  const pass = process.env.BREVO_SMTP_KEY;
  if (user && pass) {
    const nodemailerMod = (await import("nodemailer")).default;
    const transporter = nodemailerMod.createTransport({
      host: "smtp-relay.brevo.com",
      port: 587,
      secure: false,
      auth: { user, pass },
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    try {
      await transporter.sendMail({
        from: `"${VTNAM_SENDER_NAME}" <${DEFAULT_SENDER_EMAIL}>`,
        replyTo: ADMIN_EMAIL,
        to: ADMIN_EMAILS,
        subject,
        html,
      });
      logger.info({ name: req.name, email: req.email }, "Pitch deck request notification sent via Brevo SMTP");
      return true;
    } catch (err) {
      logger.error({ err }, "Pitch deck request notification SMTP error");
    }
  } else {
    logger.warn("Pitch deck request notification: BREVO_SMTP_USER or BREVO_SMTP_KEY not set");
  }

  // Fallback: Brevo REST API
  const apiKey = getBrevoApiKey();
  if (apiKey) {
    try {
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: { name: VTNAM_SENDER_NAME, email: DEFAULT_SENDER_EMAIL },
          to: [{ email: ADMIN_EMAIL, name: "Darren Patterson" }],
          subject,
          htmlContent: html,
        }),
      });
      if (resp.ok) {
        logger.info({ name: req.name }, "Pitch deck request notification sent via Brevo API");
        return true;
      }
      logger.error({ err: await resp.text() }, "Pitch deck request notification Brevo API error");
    } catch (err) {
      logger.error({ err }, "Pitch deck request notification Brevo API fetch error");
    }
  }

  // Final fallback: Resend
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: `${VTNAM_SENDER_NAME} <${DEFAULT_SENDER_EMAIL}>`,
          to: [ADMIN_EMAIL],
          subject,
          html,
        }),
      });
      if (resp.ok) {
        logger.info({ name: req.name }, "Pitch deck request notification sent via Resend");
        return true;
      }
      logger.error({ err: await resp.text() }, "Pitch deck request notification Resend error");
    } catch (err) {
      logger.error({ err }, "Pitch deck request notification Resend fetch error");
    }
  }

  logger.warn({ name: req.name }, "Pitch deck request notification: no working email provider");
  return false;
}

// ── Ethereal.AI: investor access email ───────────────────────────────────────

function buildEtherealAccessEmailHtml(opts: { name: string; accessUrl: string; expiryDate: string }): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#080c14;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#080c14;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#0d1117;border:1px solid #1e2d45;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">
        <tr>
          <td style="background:linear-gradient(135deg,#0a1628 0%,#0f2040 60%,#0d1a35 100%);padding:40px 40px 30px;text-align:center;">
            <div style="font-size:11px;letter-spacing:4px;color:#4a9eff;text-transform:uppercase;margin-bottom:12px;">Ethereal.AI · Promoted by Spartan Capital</div>
            <div style="font-size:28px;font-weight:700;color:#fff;letter-spacing:1px;margin-bottom:8px;">Data Room Access Granted</div>
            <div style="width:60px;height:2px;background:#4a9eff;margin:0 auto;"></div>
          </td>
        </tr>
        <tr>
          <td style="padding:40px;">
            <p style="color:#ccc;font-size:16px;line-height:1.6;margin:0 0 20px;">Dear ${opts.name},</p>
            <p style="color:#ccc;font-size:15px;line-height:1.6;margin:0 0 24px;">
              Your request to access the <strong style="color:#fff;">Ethereal.AI — A$12M Bridge Round Pitch Deck</strong> has been approved.
            </p>
            <p style="color:#ccc;font-size:15px;line-height:1.6;margin:0 0 32px;">
              Your exclusive investor access link is below. This link is personal to you — please do not share it.
            </p>
            <div style="text-align:center;margin:0 0 32px;">
              <a href="${opts.accessUrl}"
                 style="display:inline-block;background:linear-gradient(135deg,#1a4a8a,#2563b0);color:#fff;font-family:Arial,sans-serif;font-size:15px;font-weight:700;letter-spacing:1px;text-decoration:none;padding:16px 36px;border-radius:4px;text-transform:uppercase;border:1px solid #3b82c4;">
                View Pitch Deck &rarr;
              </a>
            </div>
            <div style="background:#0a1628;border:1px solid #1e2d45;border-left:3px solid #4a9eff;border-radius:4px;padding:16px 20px;margin:0 0 24px;">
              <div style="font-size:11px;color:#888;letter-spacing:2px;text-transform:uppercase;margin-bottom:8px;">Your Access Link</div>
              <div style="font-size:12px;color:#4a9eff;word-break:break-all;font-family:monospace;">${opts.accessUrl}</div>
            </div>
            <p style="color:#888;font-size:13px;line-height:1.6;margin:0 0 8px;">
              &#8987; This link expires on <strong style="color:#ccc;">${opts.expiryDate}</strong>.
            </p>
            <p style="color:#888;font-size:13px;line-height:1.6;margin:0;">
              Questions? Reply to this email or contact <a href="mailto:contact@spartancapital.com.au" style="color:#4a9eff;">contact@spartancapital.com.au</a>
            </p>
          </td>
        </tr>
        <tr>
          <td style="background:#080c14;padding:20px 40px;border-top:1px solid #1e2d45;text-align:center;">
            <p style="color:#555;font-size:11px;margin:0;">&copy; 2025 Ethereal.AI &middot; Promoted by Spartan Capital Management Pty Ltd &middot; Confidential &amp; Proprietary</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function sendEtherealInvestorAccessEmail(opts: {
  to: string;
  name: string;
  accessUrl: string;
  expiryDate: string;
}): Promise<boolean> {
  const subject = "Your Exclusive Access to the Ethereal.AI Investor Pitch Deck";
  const html = buildEtherealAccessEmailHtml(opts);

  // 1. Brevo HTTP API
  const apiKey = getBrevoApiKey();
  if (apiKey) {
    try {
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: { name: ETHEREAL_SENDER_NAME, email: DEFAULT_SENDER_EMAIL },
          to: [{ email: opts.to, name: opts.name }],
          subject,
          htmlContent: html,
        }),
      });
      if (resp.ok) { logger.info({ to: opts.to }, "Ethereal investor access email sent via Brevo API"); return true; }
      logger.error({ err: await resp.text(), to: opts.to }, "Brevo API error for Ethereal access email");
    } catch (err) { logger.error({ err, to: opts.to }, "Brevo API request failed for Ethereal access email"); }
  }

  // 2. Brevo SMTP
  const user = process.env.BREVO_SMTP_USER;
  const pass = process.env.BREVO_SMTP_KEY;
  if (user && pass) {
    const nodemailerMod = (await import("nodemailer")).default;
    const transporter = nodemailerMod.createTransport({
      host: "smtp-relay.brevo.com", port: 587, secure: false, auth: { user, pass },
      connectionTimeout: 15000, greetingTimeout: 10000, socketTimeout: 15000,
    });
    try {
      await transporter.sendMail({ from: `"${ETHEREAL_SENDER_NAME}" <${DEFAULT_SENDER_EMAIL}>`, to: `"${opts.name}" <${opts.to}>`, subject, html });
      logger.info({ to: opts.to }, "Ethereal investor access email sent via Brevo SMTP");
      return true;
    } catch (err) { logger.error({ err, to: opts.to }, "Brevo SMTP error for Ethereal access email"); }
  }

  // 3. Resend
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: `${ETHEREAL_SENDER_NAME} <${DEFAULT_SENDER_EMAIL}>`, to: [`${opts.name} <${opts.to}>`], subject, html }),
      });
      if (resp.ok) { logger.info({ to: opts.to }, "Ethereal investor access email sent via Resend"); return true; }
      logger.error({ err: await resp.text(), to: opts.to }, "Resend error for Ethereal access email");
    } catch (err) { logger.error({ err, to: opts.to }, "Resend request failed for Ethereal access email"); }
  }

  // 4. Gmail OAuth
  try {
    const gmailToken = await gmailOAuthService.getValidAccessToken();
    if (gmailToken) {
      const messageParts = [`From: ${ETHEREAL_SENDER_NAME} <${DEFAULT_SENDER_EMAIL}>`, `To: ${opts.to}`, `Subject: ${subject}`, `MIME-Version: 1.0`, `Content-Type: text/html; charset=utf-8`, ``, html];
      const encodedMessage = Buffer.from(messageParts.join("\r\n")).toString("base64url");
      const resp = await fetch("https://www.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        headers: { Authorization: `Bearer ${gmailToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ raw: encodedMessage }),
      });
      if (resp.ok) { logger.info({ to: opts.to }, "Ethereal investor access email sent via Gmail"); return true; }
      logger.error({ err: await resp.text(), to: opts.to }, "Gmail error for Ethereal access email");
    }
  } catch (err) { logger.error({ err, to: opts.to }, "Gmail request failed for Ethereal access email"); }

  logger.error({ to: opts.to }, "All email providers failed for Ethereal investor access email");
  return false;
}

export async function sendEtherealNdaEmail(opts: {
  to: string;
  name: string;
}): Promise<boolean> {
  const subject = "Ethereal.AI Mutual Non-Disclosure Deed";
  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#080c14;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#080c14;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#0d1117;border:1px solid #1e2d45;max-width:600px;width:100%;">
        <tr><td style="padding:36px 40px;border-bottom:1px solid #1e2d45;">
          <div style="font-size:11px;letter-spacing:3px;color:#4a9eff;text-transform:uppercase;margin-bottom:10px;">Ethereal.AI · Promoted by Spartan Capital</div>
          <div style="font-size:26px;font-weight:700;color:#fff;">Mutual Non-Disclosure Deed</div>
        </td></tr>
        <tr><td style="padding:36px 40px;color:#ccc;font-size:15px;line-height:1.7;">
          <p>Dear ${opts.name},</p>
          <p>Thank you for your interest in the Ethereal.AI Hall 1 investment opportunity.</p>
          <p>The Mutual Non-Disclosure Deed is attached. Please complete the Party B details, execute the deed, and return the signed copy by replying to this email.</p>
          <p>Data-room access will be issued after the signed deed has been received and confirmed.</p>
          <p style="margin-top:28px;">Regards,<br><strong style="color:#fff;">Spartan Capital Management</strong><br>AFSL 514394</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  let nda: Buffer;
  try {
    nda = await readFile(ETHEREAL_NDA_PATH);
  } catch (err) {
    logger.error({ err, path: ETHEREAL_NDA_PATH }, "Ethereal NDA attachment could not be read");
    return false;
  }
  const content = nda.toString("base64");

  const apiKey = getBrevoApiKey();
  if (apiKey) {
    try {
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: { name: ETHEREAL_SENDER_NAME, email: DEFAULT_SENDER_EMAIL },
          replyTo: { email: DEFAULT_SENDER_EMAIL, name: DEFAULT_SENDER_NAME },
          to: [{ email: opts.to, name: opts.name }],
          subject,
          htmlContent: html,
          attachment: [{ content, name: ETHEREAL_NDA_FILENAME }],
        }),
      });
      if (resp.ok) {
        logger.info({ to: opts.to }, "Ethereal NDA sent via Brevo API");
        return true;
      }
      logger.error({ err: await resp.text(), to: opts.to }, "Brevo API error for Ethereal NDA");
    } catch (err) {
      logger.error({ err, to: opts.to }, "Brevo API request failed for Ethereal NDA");
    }
  }

  const user = process.env.BREVO_SMTP_USER;
  const pass = process.env.BREVO_SMTP_KEY;
  if (user && pass) {
    const transporter = nodemailer.createTransport({
      host: "smtp-relay.brevo.com",
      port: 587,
      secure: false,
      auth: { user, pass },
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    try {
      await transporter.sendMail({
        from: `"${ETHEREAL_SENDER_NAME}" <${DEFAULT_SENDER_EMAIL}>`,
        replyTo: DEFAULT_SENDER_EMAIL,
        to: `"${opts.name}" <${opts.to}>`,
        subject,
        html,
        attachments: [{
          filename: ETHEREAL_NDA_FILENAME,
          content: nda,
          contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        }],
      });
      logger.info({ to: opts.to }, "Ethereal NDA sent via Brevo SMTP");
      return true;
    } catch (err) {
      logger.error({ err, to: opts.to }, "Brevo SMTP error for Ethereal NDA");
    }
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: `${ETHEREAL_SENDER_NAME} <${DEFAULT_SENDER_EMAIL}>`,
          reply_to: DEFAULT_SENDER_EMAIL,
          to: [`${opts.name} <${opts.to}>`],
          subject,
          html,
          attachments: [{ filename: ETHEREAL_NDA_FILENAME, content }],
        }),
      });
      if (resp.ok) {
        logger.info({ to: opts.to }, "Ethereal NDA sent via Resend");
        return true;
      }
      logger.error({ err: await resp.text(), to: opts.to }, "Resend error for Ethereal NDA");
    } catch (err) {
      logger.error({ err, to: opts.to }, "Resend request failed for Ethereal NDA");
    }
  }

  logger.error({ to: opts.to }, "All attachment-capable providers failed for Ethereal NDA");
  return false;
}

export async function sendEtherealKycInviteEmail(opts: {
  to: string;
  name: string;
  kycUrl: string;
}): Promise<boolean> {
  const subject = "Complete your Ethereal.AI AML/KYC verification";
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#080c14;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;background:#080c14"><tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#0d1117;border:1px solid #1e2d45">
<tr><td style="padding:34px 40px;border-bottom:1px solid #1e2d45"><div style="font-size:11px;letter-spacing:3px;color:#4a9eff;text-transform:uppercase">Ethereal.AI · Promoted by Spartan Capital</div><h1 style="color:#fff;font-size:25px;margin:10px 0 0">AML/KYC verification</h1></td></tr>
<tr><td style="padding:36px 40px;color:#ccc;font-size:15px;line-height:1.7">
<p>Dear ${opts.name},</p>
<p>As part of the investor verification process, please complete the AML/KYC form and upload your identity documents.</p>
<p style="margin:28px 0"><a href="${opts.kycUrl}" style="display:inline-block;background:#4a9eff;color:#06101f;text-decoration:none;font-weight:700;padding:14px 24px">Complete AML/KYC verification</a></p>
<p>This secure link is personal to you. Please do not forward it.</p>
<p style="margin-top:28px">Regards,<br><strong style="color:#fff">Spartan Capital Management</strong><br>AFSL 514394</p>
</td></tr></table></td></tr></table></body></html>`;

  const apiKey = getBrevoApiKey();
  if (apiKey) {
    try {
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: { name: ETHEREAL_SENDER_NAME, email: DEFAULT_SENDER_EMAIL },
          replyTo: { email: DEFAULT_SENDER_EMAIL, name: DEFAULT_SENDER_NAME },
          to: [{ email: opts.to, name: opts.name }],
          subject,
          htmlContent: html,
        }),
      });
      if (resp.ok) return true;
      logger.error({ err: await resp.text(), to: opts.to }, "Brevo API error for Ethereal KYC invitation");
    } catch (err) {
      logger.error({ err, to: opts.to }, "Brevo API request failed for Ethereal KYC invitation");
    }
  }

  const user = process.env.BREVO_SMTP_USER;
  const pass = process.env.BREVO_SMTP_KEY;
  if (user && pass) {
    try {
      const transporter = nodemailer.createTransport({
        host: "smtp-relay.brevo.com", port: 587, secure: false, auth: { user, pass },
        connectionTimeout: 15000, greetingTimeout: 10000, socketTimeout: 15000,
      });
      await transporter.sendMail({
        from: `"${ETHEREAL_SENDER_NAME}" <${DEFAULT_SENDER_EMAIL}>`,
        replyTo: DEFAULT_SENDER_EMAIL,
        to: `"${opts.name}" <${opts.to}>`,
        subject,
        html,
      });
      return true;
    } catch (err) {
      logger.error({ err, to: opts.to }, "Brevo SMTP error for Ethereal KYC invitation");
    }
  }
  return false;
}

// ── Ethereal.AI: notify admin of new investor enquiry ────────────────────────
export async function sendEtherealEnquiryNotification(enquiry: {
  name: string;
  email: string;
  phone?: string | null;
  investmentAmount?: string | null;
  message?: string | null;
}): Promise<boolean> {
  const ADMIN_EMAIL = "dp@spartancapital.com.au";
  const subject = `New Ethereal.AI Investor Enquiry — ${enquiry.name}`;
  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#080c14;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#080c14;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#0d1117;border:1px solid #1e2d45;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">
<tr><td style="background:linear-gradient(135deg,#0a1628 0%,#0f2040 100%);padding:24px 40px;border-bottom:1px solid #1e2d45;">
  <div style="font-size:11px;letter-spacing:3px;color:#4a9eff;text-transform:uppercase;margin-bottom:8px;">Ethereal.AI Investor Portal</div>
  <div style="font-size:22px;font-weight:700;color:#fff;">New Investor Enquiry</div>
</td></tr>
<tr><td style="padding:32px 40px;">
  <p style="color:#ccc;font-size:14px;margin:0 0 24px;line-height:1.6;">
    A new investor has expressed interest in the <strong style="color:#fff;">Ethereal.AI Bridge Round</strong>.
  </p>
  <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;">
    <tr style="border-bottom:1px solid #1e2d45;"><td style="color:#888;font-size:12px;width:35%;">Name</td><td style="color:#fff;font-size:14px;font-weight:600;">${enquiry.name}</td></tr>
    <tr style="border-bottom:1px solid #1e2d45;"><td style="color:#888;font-size:12px;">Email</td><td style="color:#4a9eff;font-size:14px;">${enquiry.email}</td></tr>
    ${enquiry.phone ? `<tr style="border-bottom:1px solid #1e2d45;"><td style="color:#888;font-size:12px;">Phone</td><td style="color:#fff;font-size:14px;">${enquiry.phone}</td></tr>` : ""}
    ${enquiry.investmentAmount ? `<tr style="border-bottom:1px solid #1e2d45;"><td style="color:#888;font-size:12px;">Investment Amount</td><td style="color:#fff;font-size:14px;font-weight:600;">${enquiry.investmentAmount}</td></tr>` : ""}
    ${enquiry.message ? `<tr><td style="color:#888;font-size:12px;vertical-align:top;padding-top:12px;">Message</td><td style="color:#ccc;font-size:14px;padding-top:12px;">${enquiry.message}</td></tr>` : ""}
  </table>
  <div style="text-align:center;margin:32px 0 8px;">
    <a href="${ADMIN_PORTAL_URL}/ethereal-ai"
       style="display:inline-block;background:linear-gradient(135deg,#1a4a8a,#0d3a6e);color:#fff;font-family:Arial,sans-serif;font-size:14px;font-weight:700;letter-spacing:1px;text-decoration:none;padding:14px 32px;border-radius:4px;text-transform:uppercase;border:1px solid #2a5a9a;">
      View in Admin Portal &rarr;
    </a>
  </div>
</td></tr>
<tr><td style="background:#080c14;padding:16px 40px;border-top:1px solid #1e2d45;text-align:center;">
  <p style="color:#555;font-size:11px;margin:0;">&copy; 2025 Ethereal.AI · Promoted by Spartan Capital Management Pty Ltd</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;

  logger.info({ name: enquiry.name, email: enquiry.email }, "Ethereal enquiry notification: attempting delivery");

  const user = process.env.BREVO_SMTP_USER;
  const pass = process.env.BREVO_SMTP_KEY;
  if (user && pass) {
    const nodemailerMod = (await import("nodemailer")).default;
    const transporter = nodemailerMod.createTransport({
      host: "smtp-relay.brevo.com", port: 587, secure: false, auth: { user, pass },
      connectionTimeout: 15000, greetingTimeout: 10000, socketTimeout: 15000,
    });
    try {
      await transporter.sendMail({ from: `"${ETHEREAL_SENDER_NAME}" <${DEFAULT_SENDER_EMAIL}>`, replyTo: ADMIN_EMAIL, to: ADMIN_EMAILS, subject, html });
      logger.info({ name: enquiry.name }, "Ethereal enquiry notification sent via Brevo SMTP");
      return true;
    } catch (err) { logger.error({ err }, "Ethereal enquiry notification SMTP error"); }
  }
  const apiKey = getBrevoApiKey();
  if (apiKey) {
    const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ sender: { name: ETHEREAL_SENDER_NAME, email: DEFAULT_SENDER_EMAIL }, to: [{ email: ADMIN_EMAIL, name: "Darren Patterson" }], subject, htmlContent: html }),
    });
    if (resp.ok) { logger.info({ name: enquiry.name }, "Ethereal enquiry notification sent via Brevo API"); return true; }
    logger.error({ err: await resp.text() }, "Ethereal enquiry notification Brevo API error");
  }
  logger.warn({ name: enquiry.name }, "Ethereal enquiry notification: no working email provider");
  return false;
}

// ── Ethereal.AI: notify admin of new pitch deck access request ────────────────
export async function sendEtherealPitchDeckRequestNotification(req: {
  name: string;
  email: string;
  phone: string;
  company?: string | null;
  message?: string | null;
}): Promise<boolean> {
  const ADMIN_EMAIL = "dp@spartancapital.com.au";
  const subject = `New Ethereal.AI Pitch Deck Request — ${req.name}`;
  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#080c14;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#080c14;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#0d1117;border:1px solid #1e2d45;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">
<tr><td style="background:linear-gradient(135deg,#0a1628 0%,#0f2040 100%);padding:24px 40px;border-bottom:1px solid #1e2d45;">
  <div style="font-size:11px;letter-spacing:3px;color:#4a9eff;text-transform:uppercase;margin-bottom:8px;">Ethereal.AI Investor Portal</div>
  <div style="font-size:22px;font-weight:700;color:#fff;">New Pitch Deck Access Request</div>
</td></tr>
<tr><td style="padding:32px 40px;">
  <p style="color:#ccc;font-size:14px;margin:0 0 24px;line-height:1.6;">
    Someone has requested access to the <strong style="color:#fff;">Ethereal.AI Investor Pitch Deck</strong>. Their request is pending your approval.
  </p>
  <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;">
    <tr style="border-bottom:1px solid #1e2d45;"><td style="color:#888;font-size:12px;width:35%;">Name</td><td style="color:#fff;font-size:14px;font-weight:600;">${req.name}</td></tr>
    <tr style="border-bottom:1px solid #1e2d45;"><td style="color:#888;font-size:12px;">Email</td><td style="color:#4a9eff;font-size:14px;">${req.email}</td></tr>
    <tr style="border-bottom:1px solid #1e2d45;"><td style="color:#888;font-size:12px;">Mobile</td><td style="color:#fff;font-size:14px;">${req.phone}</td></tr>
    ${req.company ? `<tr style="border-bottom:1px solid #1e2d45;"><td style="color:#888;font-size:12px;">Company</td><td style="color:#fff;font-size:14px;">${req.company}</td></tr>` : ""}
    ${req.message ? `<tr><td style="color:#888;font-size:12px;vertical-align:top;padding-top:12px;">Message</td><td style="color:#ccc;font-size:14px;padding-top:12px;">${req.message}</td></tr>` : ""}
  </table>
  <div style="text-align:center;margin:32px 0 8px;">
    <a href="${ADMIN_PORTAL_URL}/ethereal-ai"
       style="display:inline-block;background:linear-gradient(135deg,#1a4a8a,#0d3a6e);color:#fff;font-family:Arial,sans-serif;font-size:14px;font-weight:700;letter-spacing:1px;text-decoration:none;padding:14px 32px;border-radius:4px;text-transform:uppercase;border:1px solid #2a5a9a;">
      Review &amp; Approve in Admin Portal &rarr;
    </a>
  </div>
</td></tr>
<tr><td style="background:#080c14;padding:16px 40px;border-top:1px solid #1e2d45;text-align:center;">
  <p style="color:#555;font-size:11px;margin:0;">&copy; 2025 Ethereal.AI · Promoted by Spartan Capital Management Pty Ltd</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;

  logger.info({ name: req.name, email: req.email }, "Ethereal pitch deck request notification: attempting delivery");

  const apiKey = getBrevoApiKey();
  if (apiKey) {
    try {
      const recipients = ADMIN_EMAILS.split(",").map((email) => ({ email: email.trim() }));
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ sender: { name: ETHEREAL_SENDER_NAME, email: DEFAULT_SENDER_EMAIL }, to: recipients, subject, htmlContent: html }),
      });
      if (resp.ok) { logger.info({ name: req.name }, "Ethereal pitch deck request notification sent via Brevo API"); return true; }
      logger.error({ err: await resp.text() }, "Ethereal pitch deck request notification Brevo API error");
    } catch (err) {
      logger.error({ err }, "Ethereal pitch deck request notification Brevo API request failed");
    }
  }
  const user = process.env.BREVO_SMTP_USER;
  const pass = process.env.BREVO_SMTP_KEY;
  if (user && pass) {
    const nodemailerMod = (await import("nodemailer")).default;
    const transporter = nodemailerMod.createTransport({
      host: "smtp-relay.brevo.com", port: 587, secure: false, auth: { user, pass },
      connectionTimeout: 15000, greetingTimeout: 10000, socketTimeout: 15000,
    });
    try {
      await transporter.sendMail({ from: `"${ETHEREAL_SENDER_NAME}" <${DEFAULT_SENDER_EMAIL}>`, replyTo: ADMIN_EMAIL, to: ADMIN_EMAILS, subject, html });
      logger.info({ name: req.name }, "Ethereal pitch deck request notification sent via Brevo SMTP");
      return true;
    } catch (err) { logger.error({ err }, "Ethereal pitch deck request notification SMTP error"); }
  }
  logger.warn({ name: req.name }, "Ethereal pitch deck request notification: no working email provider");
  return false;
}

// ── Main entry point ──────────────────────────────────────────────────────────
export async function sendPitchDeckAccessGrantedEmail(opts: {
  to: string;
  name: string;
  accessUrl: string;
  expiryDate: string;
}): Promise<boolean> {
  try {
    if (await sendViaBrevo(opts)) return true;       // uses BREVO_API_KEY — IP-independent, preferred
    if (await sendViaBrevoSmtp(opts)) return true;   // uses BREVO_SMTP_USER + BREVO_SMTP_KEY — IP-dependent fallback
    if (await sendViaResend(opts)) return true;      // uses RESEND_API_KEY
    if (await sendViaGmail(opts)) return true;       // uses Gmail OAuth
    logger.error({ to: opts.to }, "All email providers failed — configure BREVO_API_KEY or another email provider");
    return false;
  } catch (err) {
    logger.error({ err, to: opts.to }, "Unexpected error sending investor access email");
    return false;
  }
}

/** Backwards-compatible entry point used by existing pitch-deck routes. */
export const sendInvestorAccessEmail = sendPitchDeckAccessGrantedEmail;
