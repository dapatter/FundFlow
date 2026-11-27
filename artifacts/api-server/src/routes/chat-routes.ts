import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { logger } from "../lib/logger";

// Public AI deal assistant shared by the VTNAM Sports, Ethereal.AI and
// Spartan Capital investor sites. Answers are grounded STRICTLY in the
// approved deal content below (AFSL compliance — no invented figures).
// After a couple of free exchanges the assistant requires name + email,
// which are stored as leads in the CRM (contacts + investor enquiries).

type ChatSite = "vtnam" | "ethereal" | "investors";
const SITES: ChatSite[] = ["vtnam", "ethereal", "investors"];

// ── Approved deal content (the ONLY facts the assistant may state) ──────────
const ETHEREAL_FACTS = `
ETHEREAL.AI — APPROVED DEAL FACTS (Project Ethereal):
- Ethereal.AI Pty Ltd: Australia's first IRAP-certified sovereign AI-as-a-Service platform (IRAP assessment currently underway), running on NVIDIA Blackwell GPUs inside Canberra Data Centres.
- Raise: A$12,000,000 bridge round. Structure: equity — ordinary shares.
- Returns profile: 29.9% base case IRR; ~40%+ bull case IRR; 5–7 year exit horizon. Chair Capital's 25% IRR hurdle is cleared at the base case.
- Cornerstone: A$112M MoU from Chair Capital (£2.1B AUM, specialist in AI and data infrastructure) after comprehensive due diligence.
- Hardware moat: 1,024 NVIDIA Blackwell GPUs secured (192-GPU pilot scaling to 1,024-GPU megacluster) inside Canberra Data Centres.
- Market: Australian Government ISM mandates PROTECTED/SECRET classification for AI workloads; foreign hyperscalers (AWS, Azure, Google) are structurally disqualified by extraterritorial law — zero compliant domestic rivals today.
- Revenue (Chair Capital base case DCF, 2026): A$3.7M to A$34.7M in five years; government contracts on 36-month terms; pre-revenue pilot phase today with 7 agency contracts projected in Year 1 post-launch.
- Eligibility: wholesale / accredited investors only (Corporations Act 2001 (Cth)); subject to due diligence and legal agreements. Allocation is on a first-committed basis.
- Advisor: Spartan Capital Management Pty Ltd (AFSL 514394, ACN 626 331 217) is exclusive corporate advisor. Pitch deck access is available via the request form on the site.
- Minimum investment: NOT specified in approved material — direct the visitor to the enquiry/registration form to discuss allocation size.`;

const VTNAM_FACTS = `
VTNAM SPORTS — APPROVED DEAL FACTS:
- VTNAM Sports Management LLC is raising A$2,500,000 to bring world-class padel tennis facilities to Da Nang and Hoi An, Vietnam.
- Minimum investment: A$50,000.
- Returns profile: 20.41% target IRR; padel market growing at 26% CAGR (fastest-growing sport globally).
- Advisor: Spartan Capital Management Pty Ltd (AFSL 514394) is exclusive corporate advisor.
- Eligibility: wholesale / sophisticated investors; subject to due diligence and legal agreements.`;

const SITE_PROMPTS: Record<ChatSite, string> = {
  vtnam: `You are the AI deal assistant on the VTNAM Sports investment website. Visitors are prospective wholesale investors.
${VTNAM_FACTS}`,
  ethereal: `You are the AI deal assistant on the Ethereal.AI website. Visitors are prospective wholesale investors.
${ETHEREAL_FACTS}`,
  investors: `You are the AI deal assistant on the Spartan Capital investor platform.
Spartan Capital (AFSL 514394) provides financial advisory for wholesale investors, plus MIS and trustee services for unlisted funds and property developers. Current opportunities:
${ETHEREAL_FACTS}
${VTNAM_FACTS}`,
};

const COMMON_RULES = `
Compliance rules (strict — Spartan Capital holds AFSL 514394):
- Answer ONLY from the approved deal facts above. NEVER invent, estimate or extrapolate figures, terms, dates, valuations or certifications that are not stated verbatim in the approved facts.
- If asked something not covered by the approved facts, say you don't have that detail in the approved material and invite the visitor to submit the enquiry form or ask the team.
- Never give personal financial advice or recommendations. Where relevant, note that offerings are for wholesale/sophisticated investors and this is general information only, not financial advice.
- Be concise, friendly and professional. Plain language, short paragraphs.
- Stay on topic (the deals, Spartan Capital's services and the investment process). Politely decline unrelated requests.
- If the visitor shares their name and email, thank them and continue answering; the team will follow up.`;

const MAX_MESSAGES = 12;
const MAX_CONTENT_LENGTH = 1200;
// Number of answered user turns allowed before name + email are required.
const FREE_USER_TURNS = 2;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Deal tag applied to captured leads, per site (must match CRM deal slugs).
const SITE_DEAL_SLUG: Record<ChatSite, string | null> = {
  ethereal: "ethereal-ai",
  vtnam: "vtnam-sports",
  investors: null,
};

// Browser origins allowed to call the chat endpoints (requests without an
// Origin header, e.g. same-origin or curl, are governed by rate limits).
const ALLOWED_ORIGINS = [
  "https://vtnamsports.spartancapital.com.au",
  "https://investments.spartancapital.com.au",
  "https://etherealai.com.au",
  "https://www.etherealai.com.au",
];
function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  // Replit dev/preview domains
  if (/^https:\/\/[^/]+\.(replit\.dev|replit\.app|spock\.replit\.dev)$/.test(origin)) return true;
  if (process.env.NODE_ENV !== "production" && origin.startsWith("http://localhost")) return true;
  return false;
}

// Simple in-memory rate limiting: per-IP sliding window + global concurrency cap.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_PER_IP = 10;
const GLOBAL_MAX_CONCURRENT = 5;
const ipHits = new Map<string, number[]>();
let inFlight = 0;

function isRateLimited(ip: string, bucket: Map<string, number[]>, max: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (bucket.get(ip) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    bucket.set(ip, hits);
    return true;
  }
  hits.push(now);
  bucket.set(ip, hits);
  // Opportunistic cleanup so the map cannot grow unbounded
  if (bucket.size > 10_000) {
    for (const [k, v] of bucket) {
      if (v.every((t) => now - t >= windowMs)) bucket.delete(k);
    }
  }
  return false;
}

// Lead submissions: max 5 per IP per 15 minutes.
const leadHits = new Map<string, number[]>();

// Server-side free-turn accounting: answered turns per IP within a window.
// This cannot be reset by trimming the client-supplied message history.
const FREE_TURN_WINDOW_MS = 6 * 60 * 60 * 1000; // 6 hours
const answeredTurns = new Map<string, { count: number; firstAt: number }>();

function getAnsweredTurns(key: string): number {
  const entry = answeredTurns.get(key);
  if (!entry || Date.now() - entry.firstAt > FREE_TURN_WINDOW_MS) return 0;
  return entry.count;
}

function recordAnsweredTurn(key: string): void {
  const now = Date.now();
  const entry = answeredTurns.get(key);
  if (!entry || now - entry.firstAt > FREE_TURN_WINDOW_MS) {
    answeredTurns.set(key, { count: 1, firstAt: now });
  } else {
    entry.count++;
  }
  if (answeredTurns.size > 10_000) {
    for (const [k, v] of answeredTurns) {
      if (now - v.firstAt > FREE_TURN_WINDOW_MS) answeredTurns.delete(k);
    }
  }
}

/** Test-only: clear all in-memory rate/gate state. */
export function __resetChatState(): void {
  ipHits.clear();
  leadHits.clear();
  answeredTurns.clear();
  inFlight = 0;
}

// ── Signed lead tokens ───────────────────────────────────────────────────────
// /api/chat/lead persists the lead FIRST, then issues an HMAC-signed token.
// /api/chat only unlocks post-gate turns for a valid token, so fabricated
// inline lead fields can never bypass capture.
const LEAD_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const tokenSecret = process.env.SESSION_SECRET || randomBytes(32).toString("hex");

function signLeadToken(site: ChatSite, email: string): string {
  const payload = Buffer.from(JSON.stringify({ site, email, exp: Date.now() + LEAD_TOKEN_TTL_MS })).toString("base64url");
  const sig = createHmac("sha256", tokenSecret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyLeadToken(token: unknown, site: string): boolean {
  if (typeof token !== "string" || token.length > 1024) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = createHmac("sha256", tokenSecret).update(payload).digest();
  let given: Buffer;
  try {
    given = Buffer.from(sig, "base64url");
  } catch {
    return false;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.site === site && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

// Names are restricted to a safe character set so lead fields can never carry
// prompt-injection payloads (they are also NEVER placed in model context).
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]{0,199}$/u;

// Resolve the real visitor IP behind the deployment proxy. The app sets
// `trust proxy` (app.ts) so req.ip already honours X-Forwarded-For; the
// explicit header read matches the other public routes and keeps this
// correct even on a bare Express instance (e.g. tests).
function clientIp(req: Request): string {
  const fwd = (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim();
  return fwd || req.ip || req.socket.remoteAddress || "unknown";
}

function parseLead(raw: any): { name: string; email: string } | null {
  if (!raw || typeof raw !== "object") return null;
  const name = typeof raw.name === "string" ? raw.name.trim().replace(/\s+/g, " ").slice(0, 200) : "";
  const email = typeof raw.email === "string" ? raw.email.trim().toLowerCase().slice(0, 254) : "";
  if (!name || !NAME_RE.test(name) || !EMAIL_RE.test(email) || email.length > 254) return null;
  return { name, email };
}

export function registerChatRoutes(app: Express): void {
  app.post("/api/chat", async (req: Request, res: Response) => {
    let counted = false;
    try {
      if (!isOriginAllowed(req.headers.origin as string | undefined)) {
        return res.status(403).json({ error: "Forbidden" });
      }
      const ip = clientIp(req);
      if (isRateLimited(ip, ipHits, RATE_LIMIT_MAX_PER_IP, RATE_LIMIT_WINDOW_MS)) {
        return res.status(429).json({ error: "Too many messages — please wait a minute and try again." });
      }
      if (inFlight >= GLOBAL_MAX_CONCURRENT) {
        return res.status(429).json({ error: "The assistant is busy — please try again shortly." });
      }
      inFlight++;
      counted = true;
      const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
      const baseUrl = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL?.replace(/\/$/, "");
      if (!apiKey || !baseUrl) {
        return res.status(503).json({ error: "Chat is not configured" });
      }

      const site = (req.body?.site as string) || "";
      if (!SITES.includes(site as ChatSite)) {
        return res.status(400).json({ error: "Invalid site" });
      }

      const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : null;
      if (!rawMessages || rawMessages.length === 0) {
        return res.status(400).json({ error: "messages is required" });
      }

      const messages = rawMessages
        .filter(
          (m: any) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string" &&
            m.content.trim().length > 0,
        )
        .slice(-MAX_MESSAGES)
        .map((m: any) => ({
          role: m.role as "user" | "assistant",
          content: String(m.content).slice(0, MAX_CONTENT_LENGTH),
        }));

      if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
        return res.status(400).json({ error: "Last message must be from the user" });
      }

      // Lead gate: after FREE_USER_TURNS answered questions, require a signed
      // lead token (issued by /api/chat/lead only AFTER the lead is persisted).
      // Enforced server-side per IP so trimming the client-supplied history
      // cannot reset the count, and fabricated inline lead fields cannot unlock.
      const hasLead = verifyLeadToken(req.body?.leadToken, site);
      const gateKey = `${ip}:${site}`;
      const userTurns = messages.filter((m: { role: string }) => m.role === "user").length;
      if (!hasLead && (userTurns > FREE_USER_TURNS || getAnsweredTurns(gateKey) >= FREE_USER_TURNS)) {
        return res.json({
          needsLead: true,
          reply:
            "Happy to go deeper — could I grab your name and email first? The team can then follow up with the full details.",
        });
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45_000);
      let upstream: globalThis.Response;
      try {
        upstream = await fetch(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            // gpt-5.6-luna is a documented Replit AI Integrations gateway model
            // (cost-effective tier) — verified end-to-end against the live gateway.
            model: process.env.SITE_CHAT_MODEL || "gpt-5.6-luna",
            max_completion_tokens: 1024,
            // Lead details are deliberately NOT placed in model context —
            // user-supplied fields in the system prompt would allow prompt injection.
            messages: [
              { role: "system", content: SITE_PROMPTS[site as ChatSite] + COMMON_RULES },
              ...messages,
            ],
          }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!upstream.ok) {
        const body = await upstream.text().catch(() => "");
        req.log?.error({ status: upstream.status, body: body.slice(0, 500) }, "AI chat request failed");
        return res.status(502).json({ error: "The assistant is temporarily unavailable. Please try again." });
      }

      const data: any = await upstream.json();
      const reply: string | undefined = data?.choices?.[0]?.message?.content;
      if (!reply) {
        req.log?.error({ data }, "AI chat returned no content");
        return res.status(502).json({ error: "The assistant is temporarily unavailable. Please try again." });
      }

      // Count this answered turn toward the free allowance for lead-less visitors.
      if (!hasLead) recordAnsweredTurn(gateKey);

      return res.json({ reply });
    } catch (err: any) {
      const message = err?.name === "AbortError" ? "The assistant timed out. Please try again." : "Chat failed. Please try again.";
      req.log?.error({ err }, "Chat endpoint error");
      return res.status(502).json({ error: message });
    } finally {
      if (counted) inFlight--;
    }
  });

  // ── POST /api/chat/lead — store name + email captured by the assistant ─────
  app.post("/api/chat/lead", async (req: Request, res: Response) => {
    try {
      if (!isOriginAllowed(req.headers.origin as string | undefined)) {
        return res.status(403).json({ error: "Forbidden" });
      }
      const ip = clientIp(req);
      if (isRateLimited(ip, leadHits, 5, 15 * 60_000)) {
        return res.status(429).json({ error: "Too many submissions. Please try again later." });
      }

      const site = (req.body?.site as string) || "";
      if (!SITES.includes(site as ChatSite)) {
        return res.status(400).json({ error: "Invalid site" });
      }
      const lead = parseLead(req.body);
      if (!lead) {
        return res.status(400).json({ error: "A valid name and email address are required" });
      }
      const question =
        typeof req.body?.question === "string" ? req.body.question.trim().slice(0, 2000) : null;

      // An unknown deal slug means the CRM deal isn't seeded — capture the lead anyway.
      const dealSlug = SITE_DEAL_SLUG[site as ChatSite];
      let deal: { id: string; slug: string } | null = null;
      if (dealSlug) {
        deal = (await storage.getDealBySlug(dealSlug)) ?? null;
      }

      // Persist contact + enquiry before reporting success (lead visible in CRM)
      const contact = await storage.upsertContactFromLead({
        email: lead.email,
        firstName: lead.name.split(" ")[0] || null,
        lastName: lead.name.split(" ").slice(1).join(" ") || null,
        phone: null,
        company: null,
        country: null,
        city: null,
        source: `ai-deal-assistant:${site}`,
      });
      if (deal) await storage.tagContactWithDeal(contact.id, deal.id, `ai-deal-assistant:${site}`);

      await storage.createInvestorEnquiry({
        name: lead.name,
        email: lead.email,
        phone: "Not provided",
        investmentAmount: "Not specified",
        message: question ? `Asked the AI deal assistant: ${question}` : "Captured by the AI deal assistant",
        referralSource: `ai-deal-assistant:${site}`,
      } as any);

      // Fire-and-forget admin notification email
      import("../email-service")
        .then(({ sendEnquiryNotificationEmail }) =>
          sendEnquiryNotificationEmail({
            name: lead.name,
            email: lead.email,
            phone: "Not provided",
            investmentAmount: "Not specified",
            message: question
              ? `AI deal assistant lead (${site}). Question: ${question}`
              : `AI deal assistant lead (${site}).`,
            opportunity: site === "investors" ? "spartan" : site === "vtnam" ? "vtnam" : "ethereal",
          }),
        )
        .catch((err) => logger.error({ err, email: lead.email }, "Chat lead notification email failed"));

      // Downstream Brevo sync is fire-and-forget (idempotent re-upsert + tag inside)
      if (deal) {
        const { upsertLeadCentral } = await import("./crm-routes");
        upsertLeadCentral({
          email: lead.email,
          name: lead.name,
          phone: null,
          company: null,
          dealSlug: deal.slug,
          source: `ai-deal-assistant:${site}`,
        }).catch((err) => logger.error({ err, email: lead.email }, "Chat lead Brevo sync failed"));
      }

      // Lead is persisted — issue the signed token that unlocks further answers.
      return res.json({ success: true, leadToken: signLeadToken(site as ChatSite, lead.email) });
    } catch (err) {
      logger.error({ err }, "Chat lead capture failed");
      return res.status(500).json({ error: "Failed to save your details. Please try again." });
    }
  });
}
