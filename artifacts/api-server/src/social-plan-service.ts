// Shared social plan generation — used by the CRM routes and the autopilot in the scheduler.
import { storage } from "./storage";

export interface PlanItem {
  platform: "twitter" | "linkedin";
  content: string;
  scheduledFor: string; // ISO
}

// Default narrative used by the autopilot when no override is set in settings (key: social_autopilot_context).
export const DEFAULT_AUTOPILOT_CONTEXT = `Spartan Capital Management — two live opportunities for wholesale/institutional investors:

1. Ethereal.AI — not another AI application, the critical infrastructure layer of Australian sovereign AI. The market is funding a thousand boats; Ethereal owns the strait. Raising A$12m bridge seed round ahead of a A$112m Series A. 29.9% base case IRR. Limited allocations.

2. VTNAM Sports (padel) — world's fastest-growing sport meets Vietnam. A$2.5m raise for padel facilities, Da Nang first. Exclusive Laykold court surface rights. Strong IRR targets. Wholesale investors, minimum A$50k.

Site: spartancapital.com.au. Tone: confident, direct, institutional-grade — no hype clichés.`;

// Call AI: try Grok first, fall back to the Replit AI gateway.
export async function callSocialAI(systemPrompt: string, userPrompt: string, maxTokens = 3000): Promise<{ content: string; model: string }> {
  const attempts: { base: string; key: string; model: string }[] = [];
  if (process.env.XAI_API_KEY) attempts.push({ base: "https://api.x.ai/v1", key: process.env.XAI_API_KEY, model: "grok-3-mini" });
  if (process.env.AI_INTEGRATIONS_OPENAI_API_KEY && process.env.AI_INTEGRATIONS_OPENAI_BASE_URL) {
    attempts.push({ base: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL.replace(/\/+$/, ""), key: process.env.AI_INTEGRATIONS_OPENAI_API_KEY, model: "gpt-4o-mini" });
  }
  if (attempts.length === 0) throw new Error("No AI provider configured");
  let lastErr = "";
  for (const a of attempts) {
    try {
      const resp = await fetch(`${a.base}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${a.key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: a.model,
          messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
          temperature: 0.8,
          max_tokens: maxTokens,
        }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!resp.ok) { lastErr = `${a.model}: HTTP ${resp.status}`; continue; }
      const data: any = await resp.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) { lastErr = `${a.model}: empty response`; continue; }
      return { content, model: a.model };
    } catch (e: any) {
      lastErr = `${a.model}: ${e.message}`;
    }
  }
  throw new Error(`All AI providers failed (${lastErr})`);
}

// Sydney is UTC+10 in AEST; +11 in AEDT (Oct–Apr). Compute offset via Intl so schedule times stay correct year-round.
export function sydneyOffsetHours(date: Date): number {
  const utc = new Date(date.toLocaleString("en-US", { timeZone: "UTC" }));
  const syd = new Date(date.toLocaleString("en-US", { timeZone: "Australia/Sydney" }));
  return Math.round((syd.getTime() - utc.getTime()) / 3_600_000);
}

// Build UTC Date for a Sydney-local time on day offset from tomorrow (tomorrow = Sydney's tomorrow, not UTC's).
export function sydneyTimeUTC(daysFromTomorrow: number, hour: number, minute: number): Date {
  const now = new Date();
  const [y, m, day] = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(now).split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, day + 1 + daysFromTomorrow, hour, minute));
  d.setUTCHours(d.getUTCHours() - sydneyOffsetHours(d));
  return d;
}

export async function generateSocialPlan(opts: {
  context: string;
  days: number;
  xPosts: number;
  linkedinPosts: number;
}): Promise<{ plan: PlanItem[]; model: string; shortfall: number }> {
  const nDays = Math.min(Math.max(Number(opts.days) || 7, 1), 31);
  const nX = Math.min(Math.max(Number(opts.xPosts) || 0, 0), 14);
  const nLi = Math.min(Math.max(Number(opts.linkedinPosts) || 0, 0), 14);
  if (nX + nLi === 0) throw new Error("Request at least one post");
  if (!opts.context.trim()) throw new Error("Context required");

  const systemPrompt = `You are a sharp investment marketing copywriter for Spartan Capital Management, a boutique investment firm targeting wholesale and institutional investors. You write punchy, authentic posts. Never use clichés like "game-changing" or "revolutionary". Vary angles across posts: category/infrastructure narrative, scarcity (limited allocations), traction/social proof, market timing, direct CTA. Each post must stand alone and not repeat another post's angle.`;
  const userPrompt = `Create a ${nDays}-day social posting plan for this opportunity:\n\n${opts.context}\n\nGenerate exactly ${nX} X (Twitter) posts (STRICT max 270 characters each, 1-2 hashtags, no em dashes) and exactly ${nLi} LinkedIn posts (120-250 words, professional narrative, paragraph breaks, CTA at end).\n\nReturn raw JSON only (no markdown fences): {"x": ["post1", ...], "linkedin": ["post1", ...]}`;

  const ai = await callSocialAI(systemPrompt, userPrompt);
  let parsed: { x?: unknown; linkedin?: unknown } = {};
  try { parsed = JSON.parse(ai.content.replace(/```json\n?|```/g, "").trim()); }
  catch { throw new Error("AI returned unparseable output — try again."); }

  const rawX = Array.isArray(parsed.x) ? parsed.x : [];
  const rawLi = Array.isArray(parsed.linkedin) ? parsed.linkedin : [];
  const xOut = rawX.slice(0, nX).map((c) => String(c).slice(0, 280)).filter((c) => c.trim());
  const liOut = rawLi.slice(0, nLi).map((c) => String(c)).filter((c) => c.trim());
  if ((nX > 0 && xOut.length === 0) || (nLi > 0 && liOut.length === 0)) {
    throw new Error("AI returned an incomplete plan — try again.");
  }
  const shortfall = (nX - xOut.length) + (nLi - liOut.length);

  // Spread posts across the window at good Sydney posting times.
  const X_TIMES: [number, number][] = [[9, 0], [13, 0], [17, 30]];
  const LI_TIMES: [number, number][] = [[8, 30], [12, 0]];
  const plan: PlanItem[] = [];
  xOut.forEach((content, i) => {
    const day = nX > 1 ? Math.round((i * (nDays - 1)) / (nX - 1)) : 0;
    const [h, m] = X_TIMES[i % X_TIMES.length];
    plan.push({ platform: "twitter", content, scheduledFor: sydneyTimeUTC(day, h, m).toISOString() });
  });
  liOut.forEach((content, i) => {
    const day = nLi > 1 ? Math.round((i * (nDays - 1)) / (nLi - 1)) : 0;
    const [h, m] = LI_TIMES[i % LI_TIMES.length];
    plan.push({ platform: "linkedin", content, scheduledFor: sydneyTimeUTC(day, h, m).toISOString() });
  });
  plan.sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor));
  return { plan, model: ai.model, shortfall };
}

// ── Autopilot: keep the queue topped up without human input ────────────────
// Runs from the scheduler. When fewer than MIN_UPCOMING scheduled posts remain,
// generates the next 7-day batch and schedules it. Pauses itself if recent
// posts are all failing (dead credentials) to avoid queueing endless failures.
const MIN_UPCOMING = 3;

export async function runSocialAutopilot(): Promise<void> {
  const enabled = (await storage.getSetting("social_autopilot")) ?? "on";
  if (enabled === "off") return;

  // Debounce across instances: skip if another run happened within 30 minutes.
  const lastRun = await storage.getSetting("social_autopilot_last_run");
  if (lastRun && Date.now() - new Date(lastRun).getTime() < 30 * 60_000) return;

  const all = await storage.getAllSocialMediaPosts();
  const upcoming = all.filter((p: any) => p.status === "scheduled");
  if (upcoming.length >= MIN_UPCOMING) return;

  // Circuit breaker: if the 3 most recent finished posts all failed, creds are dead — don't pile up more.
  const finished = all
    .filter((p: any) => p.status === "posted" || p.status === "failed")
    .sort((a: any, b: any) => new Date(b.postedAt || b.updatedAt || 0).getTime() - new Date(a.postedAt || a.updatedAt || 0).getTime());
  const lastThree = finished.slice(0, 3);
  if (lastThree.length === 3 && lastThree.every((p: any) => p.status === "failed")) {
    console.log("Social autopilot paused: last 3 posts failed (check X/LinkedIn credentials)");
    return;
  }

  await storage.setSetting("social_autopilot_last_run", new Date().toISOString());
  const context = (await storage.getSetting("social_autopilot_context")) || DEFAULT_AUTOPILOT_CONTEXT;
  console.log("Social autopilot: queue low, generating next 7-day batch...");
  const { plan, model } = await generateSocialPlan({ context, days: 7, xPosts: 3, linkedinPosts: 2 });
  for (const p of plan) {
    await storage.createSocialMediaPost({
      content: p.content.trim(),
      platforms: [p.platform],
      status: "scheduled",
      scheduledFor: new Date(p.scheduledFor),
    } as any);
  }
  console.log(`Social autopilot: scheduled ${plan.length} posts (model: ${model})`);
}
