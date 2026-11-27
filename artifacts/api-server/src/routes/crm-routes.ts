import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { logger } from "../lib/logger";
import { db } from "../db";
import { sql } from "drizzle-orm";

function requireAuth(req: any, res: any, next: any) {
  if (req.session?.isAdmin) return next();
  res.status(401).json({ error: "Unauthorized" });
}

async function syncContactToBrevoWithList(data: {
  email: string;
  name?: string | null;
  phone?: string | null;
  investmentAmount?: string | null;
  country?: string | null;
  city?: string | null;
  source?: string;
  listIds?: number[];
}): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return;
  const parts = (data.name || "").trim().split(" ");
  const firstName = parts[0] || "";
  const lastName = parts.slice(1).join(" ") || "";
  const body: any = {
    email: data.email,
    attributes: {
      FIRSTNAME: firstName,
      LASTNAME: lastName,
      ...(data.phone ? { SMS: data.phone } : {}),
      ...(data.investmentAmount ? { INVESTMENT_AMOUNT: data.investmentAmount } : {}),
      ...(data.country ? { COUNTRY: data.country } : {}),
      ...(data.city ? { CITY: data.city } : {}),
      SOURCE: data.source || "Investor Portal",
    },
    updateEnabled: true,
  };
  if (data.listIds && data.listIds.length > 0) {
    body.listIds = data.listIds;
  }
  await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers: { "api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function upsertLeadCentral(data: {
  email: string;
  name?: string | null;
  phone?: string | null;
  investmentAmount?: string | null;
  country?: string | null;
  city?: string | null;
  company?: string | null;
  dealSlug: string;
  source: string;
}): Promise<void> {
  try {
    const parts = (data.name || "").trim().split(" ");
    const firstName = parts[0] || null;
    const lastName = parts.slice(1).join(" ") || null;

    // Upsert into central contacts table
    const contact = await storage.upsertContactFromLead({
      email: data.email,
      firstName,
      lastName,
      phone: data.phone ?? null,
      country: data.country ?? null,
      city: data.city ?? null,
      company: data.company ?? null,
      source: `${data.source}:${data.dealSlug}`,
    });

    // Tag with the deal
    const deal = await storage.getDealBySlug(data.dealSlug);
    if (deal) {
      await storage.tagContactWithDeal(contact.id, deal.id, data.source);

      // Push to Brevo, including deal's list ID if configured
      const listIds = deal.brevoListId ? [deal.brevoListId] : [];
      await syncContactToBrevoWithList({
        email: data.email,
        name: data.name,
        phone: data.phone,
        investmentAmount: data.investmentAmount,
        country: data.country,
        city: data.city,
        source: `${deal.name} — ${data.source}`,
        listIds,
      });
    }
  } catch (err) {
    logger.error({ err }, `CRM central upsert failed for ${data.email}`);
  }
}

export function registerCrmRoutes(app: Express): void {

  // ── GET /api/crm/stats ────────────────────────────────────────────────────
  app.get("/api/crm/stats", requireAuth, async (_req: Request, res: Response) => {
    try {
      const stats = await storage.getCrmStats();
      res.json(stats);
    } catch (err: any) {
      logger.error({ err }, "CRM stats failed");
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // ── GET /api/crm/deals ────────────────────────────────────────────────────
  app.get("/api/crm/deals", requireAuth, async (_req: Request, res: Response) => {
    try {
      const allDeals = await storage.getAllDeals();
      res.json(allDeals);
    } catch (err: any) {
      logger.error({ err }, "CRM deals fetch failed");
      res.status(500).json({ error: "Failed to fetch deals" });
    }
  });

  // ── GET /api/crm/contacts ─────────────────────────────────────────────────
  app.get("/api/crm/contacts", requireAuth, async (req: Request, res: Response) => {
    try {
      const { dealSlug, source, search } = req.query as Record<string, string>;
      const limit = parseInt((req.query.limit as string) || "50", 10);
      const offset = parseInt((req.query.offset as string) || "0", 10);
      const result = await storage.getContactsWithDeals({ dealSlug, source, search, limit, offset });
      res.json(result);
    } catch (err: any) {
      logger.error({ err }, "CRM contacts fetch failed");
      res.status(500).json({ error: "Failed to fetch contacts" });
    }
  });

  // ── GET /api/crm/contacts/export ─────────────────────────────────────────
  // Streams a full CSV export of all matching contacts (no truncation).
  // Uses direct SQL so the 10 k in-memory cap in getContactsWithDeals does not apply.
  app.get("/api/crm/contacts/export", requireAuth, async (req: Request, res: Response) => {
    try {
      const { dealSlug, source, search } = req.query as Record<string, string>;

      // Build WHERE predicates
      const conditions: string[] = [];
      const binds: unknown[] = [];

      if (search) {
        binds.push(`%${search.toLowerCase()}%`);
        const idx = binds.length;
        conditions.push(
          `(LOWER(c.email) LIKE $${idx} OR LOWER(c.first_name) LIKE $${idx} OR LOWER(c.last_name) LIKE $${idx} OR LOWER(c.company) LIKE $${idx})`
        );
      }

      if (dealSlug) {
        binds.push(dealSlug);
        conditions.push(
          `c.id IN (SELECT cd.contact_id FROM contact_deals cd JOIN deals d ON d.id = cd.deal_id WHERE d.slug = $${binds.length})`
        );
      }

      if (source) {
        binds.push(source);
        conditions.push(
          `c.id IN (SELECT cd2.contact_id FROM contact_deals cd2 WHERE cd2.source = $${binds.length})`
        );
      }

      const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

      // Fetch all contacts plus aggregated deal slugs — no row cap
      const rawQuery = `
        SELECT
          c.email, c.first_name, c.last_name, c.company, c.job_title,
          c.phone, c.city, c.country, c.source, c.linkedin_url, c.created_at,
          STRING_AGG(d.slug, '; ' ORDER BY d.slug) AS deal_slugs
        FROM contacts c
        LEFT JOIN contact_deals cd ON cd.contact_id = c.id
        LEFT JOIN deals d ON d.id = cd.deal_id
        ${where}
        GROUP BY c.id, c.email, c.first_name, c.last_name, c.company, c.job_title,
                 c.phone, c.city, c.country, c.source, c.linkedin_url, c.created_at
        ORDER BY c.created_at DESC
      `;

      const result = await db.execute(sql.raw(rawQuery));

      const escape = (v: unknown): string => {
        if (v === null || v === undefined) return "";
        const s = String(v);
        return s.includes(",") || s.includes('"') || s.includes("\n")
          ? `"${s.replace(/"/g, '""')}"`
          : s;
      };

      const headers = [
        "Email", "First Name", "Last Name", "Company", "Job Title",
        "Phone", "City", "Country", "Source", "Deals", "LinkedIn", "Created At",
      ];

      const rows = (result.rows as any[]).map((r) =>
        [
          escape(r.email),
          escape(r.first_name),
          escape(r.last_name),
          escape(r.company),
          escape(r.job_title),
          escape(r.phone),
          escape(r.city),
          escape(r.country),
          escape(r.source),
          escape(r.deal_slugs),
          escape(r.linkedin_url),
          escape(r.created_at ? new Date(r.created_at as string).toISOString() : ""),
        ].join(",")
      );

      const csv = [headers.join(","), ...rows].join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="crm-contacts-${new Date().toISOString().slice(0, 10)}.csv"`,
      );
      res.setHeader("X-Total-Exported", String(rows.length));
      res.send(csv);
    } catch (err: any) {
      logger.error({ err }, "CRM contacts CSV export failed");
      res.status(500).json({ error: "Failed to export contacts" });
    }
  });

  // ── GET /api/crm/contacts/:id ─────────────────────────────────────────────
  app.get("/api/crm/contacts/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const contactId = req.params.id as string;
      const contact = await storage.getContactById(contactId);
      if (!contact) return void res.status(404).json({ error: "Not found" });
      const withDeals = await storage.getContactsWithDeals({ search: contact.email, limit: 1, offset: 0 });
      res.json(withDeals.contacts[0] ?? contact);
    } catch (err: any) {
      logger.error({ err }, "CRM contact fetch failed");
      res.status(500).json({ error: "Failed to fetch contact" });
    }
  });

  // ── POST /api/crm/sync/surfe ──────────────────────────────────────────────
  app.post("/api/crm/sync/surfe", requireAuth, async (_req: Request, res: Response) => {
    try {
      const { SurfeService } = await import("../surfe-service");
      const surfeService = new SurfeService(storage);
      if (!surfeService.isConfigured()) {
        return void res.status(400).json({ error: "Surfe API key not configured", success: false, synced: 0, failed: 0, total: 0 });
      }
      // Pull from Surfe API — enrichBulk fetches from Surfe and saves to contacts
      const contacts = await storage.getAllContacts(500);
      let synced = 0; let failed = 0;
      for (const c of contacts) {
        try {
          await surfeService.enrichContact(c.id);
          synced++;
        } catch { failed++; }
      }
      res.json({ success: true, synced, failed, total: contacts.length, message: "Surfe enrichment complete" });
    } catch (err: any) {
      logger.error({ err }, "CRM Surfe sync failed");
      res.status(500).json({ success: false, synced: 0, failed: 0, total: 0, message: err.message });
    }
  });

  // ── POST /api/crm/sync/folk ───────────────────────────────────────────────
  app.post("/api/crm/sync/folk", requireAuth, async (_req: Request, res: Response) => {
    try {
      const { runFolkSync, isFolkConfigured } = await import("../folk-service");
      if (!isFolkConfigured()) {
        return void res.status(400).json({ error: "Folk API key not configured", success: false, synced: 0, failed: 0, total: 0 });
      }
      // Folk workspaces can hold 100k+ people, so a full pull can take many
      // minutes — run it in the background and return immediately.
      runFolkSync()
        .then((r) => logger.info(`Folk sync finished in ${r.durationMs}ms: ${r.synced} changed, ${r.unchanged} unchanged, ${r.skipped} skipped, ${r.failed} failed, ${r.total} total (${r.message})`))
        .catch((err) => logger.error({ err }, "Background Folk sync failed"));
      res.json({ success: true, synced: 0, failed: 0, total: 0, skipped: 0, unchanged: 0, durationMs: 0, message: "Folk sync started — running in the background; check server logs for completion" });
    } catch (err: any) {
      logger.error({ err }, "CRM Folk sync failed");
      res.status(500).json({ success: false, synced: 0, failed: 0, total: 0, message: err.message });
    }
  });

  // ── POST /api/crm/sync/brevo ──────────────────────────────────────────────
  app.post("/api/crm/sync/brevo", requireAuth, async (_req: Request, res: Response) => {
    try {
      if (!process.env.BREVO_API_KEY) {
        return void res.status(503).json({ success: false, synced: 0, failed: 0, total: 0, message: "BREVO_API_KEY not configured" });
      }
      const { runBrevoPush } = await import("../brevo-push-service");
      // Bulk import of 200k+ contacts takes a while — run in the background.
      runBrevoPush()
        .then((r) => logger.info(`Brevo push finished in ${r.durationMs}ms: ${r.synced} queued, ${r.skipped} skipped, ${r.failed} failed, ${r.total} total (${r.message})`))
        .catch((err) => logger.error({ err }, "Background Brevo push failed"));
      res.json({ success: true, synced: 0, failed: 0, total: 0, skipped: 0, durationMs: 0, message: "Brevo push started — contacts are being imported into one Brevo list per source; check server logs for completion" });
    } catch (err: any) {
      logger.error({ err }, "CRM Brevo sync failed");
      res.status(500).json({ success: false, synced: 0, failed: 0, total: 0, message: err.message });
    }
  });

  // ── GET /api/crm/sync/status ───────────────────────────────────────────────
  // Large syncs run in the background; expose their completed metrics here.
  app.get("/api/crm/sync/status", requireAuth, async (_req: Request, res: Response) => {
    const [
      { isFolkSyncRunning, getLastFolkSyncResult },
      { isBrevoPushRunning, getLastBrevoPushResult },
    ] = await Promise.all([
      import("../folk-service"),
      import("../brevo-push-service"),
    ]);
    res.json({
      folk: { running: isFolkSyncRunning(), lastResult: getLastFolkSyncResult() },
      brevo: { running: isBrevoPushRunning(), lastResult: getLastBrevoPushResult() },
    });
  });

  // ── GET /api/crm/campaigns ────────────────────────────────────────────────
  app.get("/api/crm/campaigns", requireAuth, async (_req: Request, res: Response) => {
    try {
      const campaigns = await storage.getAllEmailCampaigns();
      res.json(campaigns);
    } catch (err: any) {
      logger.error({ err }, "CRM campaigns fetch failed");
      res.status(500).json({ error: "Failed to fetch campaigns" });
    }
  });

  // ── POST /api/crm/social/generate ────────────────────────────────────────
  // Generate AI social copy for X and/or LinkedIn based on a deal
  app.post("/api/crm/social/generate", requireAuth, async (req: Request, res: Response) => {
    try {
      const { deal_id, platform = "both", custom_prompt } = req.body as {
        deal_id?: string;
        platform?: "x" | "linkedin" | "both";
        custom_prompt?: string;
      };

      // Build deal context
      let dealContext = "";
      if (deal_id) {
        const allDeals = await storage.getAllDeals();
        const deal = allDeals.find((d: any) => d.id === deal_id || d.slug === deal_id);
        if (deal) {
          dealContext = `Deal name: ${deal.name}\nDeal slug: ${deal.slug}\n`;
          if (deal.description) dealContext += `Deal description: ${deal.description}\n`;
          dealContext += `Status: ${deal.active ? "Active / fundraising open" : "Closed"}\n`;
        }
      }

      const context = [dealContext, custom_prompt].filter(Boolean).join("\n");
      if (!context.trim()) {
        return void res.status(400).json({ error: "Provide a deal_id or custom_prompt to generate copy." });
      }

      // Determine which platforms to generate for
      const wantX = platform === "x" || platform === "both";
      const wantLinkedIn = platform === "linkedin" || platform === "both";

      // Build system + user prompt
      const systemPrompt = `You are a sharp investment marketing copywriter for Spartan Capital Management, a boutique investment firm. You write punchy, authentic deal announcements and investment updates. You understand capital markets, private equity, and sophisticated investor audiences. Never use clichés like "game-changing" or "revolutionary". Write in an active, confident voice.`;

      const platforms: string[] = [];
      if (wantX) platforms.push('X (Twitter): max 270 characters, punchy opener, 2-3 relevant hashtags at end, no em dashes, no quotes around the whole post');
      if (wantLinkedIn) platforms.push('LinkedIn: 150-300 words, professional narrative tone, paragraph breaks, strong CTA at end (e.g. "DM to request the information memo." or "Reply to learn more.")');

      const userPrompt = `Write social media posts for the following deal/update:\n\n${context}\n\nGenerate a post for each of these platforms:\n${platforms.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\nReturn a JSON object with keys "x" (string or null) and "linkedin" (string or null). Only include keys for the requested platforms. No markdown fences — return raw JSON only.`;

      // Try XAI first (Grok), fall back to Replit AI integrations gateway
      let aiBaseUrl = "https://api.x.ai/v1";
      let aiApiKey = process.env.XAI_API_KEY || "";
      let aiModel = "grok-3-mini";

      // If no XAI key or key looks empty, use the Replit AI integrations OpenAI proxy
      if (!aiApiKey) {
        aiBaseUrl = (process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || "").replace(/\/+$/, "");
        aiApiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY || "";
        aiModel = "gpt-4o-mini";
      }

      if (!aiApiKey || !aiBaseUrl) {
        return void res.status(503).json({ error: "No AI provider configured. Set XAI_API_KEY or AI_INTEGRATIONS_OPENAI_API_KEY." });
      }

      const aiResponse = await fetch(`${aiBaseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${aiApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: aiModel,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.7,
          max_tokens: 800,
        }),
      });

      if (!aiResponse.ok) {
        const errText = await aiResponse.text();
        logger.error({ status: aiResponse.status, body: errText }, "AI social generate failed");
        // If XAI failed due to credits, retry with fallback
        if (aiBaseUrl.includes("x.ai") && process.env.AI_INTEGRATIONS_OPENAI_API_KEY) {
          const fbBase = (process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || "").replace(/\/+$/, "");
          const fbKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
          const fbResp = await fetch(`${fbBase}/chat/completions`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${fbKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }], temperature: 0.7, max_tokens: 800 }),
          });
          if (!fbResp.ok) {
            return void res.status(502).json({ error: "AI provider unavailable. Please try again." });
          }
          const fbData: any = await fbResp.json();
          const fbRaw = fbData.choices?.[0]?.message?.content || "{}";
          let fbResult: any;
          try { fbResult = JSON.parse(fbRaw.replace(/```json\n?|```/g, "").trim()); }
          catch { fbResult = { x: wantX ? fbRaw : null, linkedin: null }; }
          return void res.json({ success: true, x: fbResult.x || null, linkedin: fbResult.linkedin || null, model: "gpt-4o-mini (fallback)" });
        }
        return void res.status(502).json({ error: "AI provider unavailable. Please try again." });
      }

      const aiData: any = await aiResponse.json();
      const rawContent = aiData.choices?.[0]?.message?.content || "{}";

      let parsed: { x?: string; linkedin?: string } = {};
      try {
        parsed = JSON.parse(rawContent.replace(/```json\n?|```/g, "").trim());
      } catch {
        // Best-effort: return raw as x copy if only X was requested
        parsed = { x: wantX ? rawContent : undefined, linkedin: wantLinkedIn ? rawContent : undefined };
      }

      // Enforce X character limit warning
      const xCopy = wantX ? (parsed.x || null) : null;
      const linkedinCopy = wantLinkedIn ? (parsed.linkedin || null) : null;

      res.json({
        success: true,
        x: xCopy,
        linkedin: linkedinCopy,
        xCharCount: xCopy ? xCopy.length : null,
        model: aiModel,
      });
    } catch (err: any) {
      logger.error({ err }, "Social generate failed");
      res.status(500).json({ error: err.message || "Failed to generate social copy" });
    }
  });

  // ── POST /api/crm/social/plan/generate ───────────────────────────────────
  // Generate a multi-day posting plan for X and LinkedIn with proposed times.
  app.post("/api/crm/social/plan/generate", requireAuth, async (req: Request, res: Response) => {
    try {
      const { deal_id, custom_prompt, days = 7, x_posts = 3, linkedin_posts = 2 } = req.body as {
        deal_id?: string; custom_prompt?: string; days?: number; x_posts?: number; linkedin_posts?: number;
      };
      let dealContext = "";
      if (deal_id) {
        const allDeals = await storage.getAllDeals();
        const deal = allDeals.find((d: any) => d.id === deal_id || d.slug === deal_id);
        if (deal) {
          dealContext = `Deal name: ${deal.name}\nDeal slug: ${deal.slug}\n${deal.description ? `Deal description: ${deal.description}\n` : ""}Status: ${deal.active ? "Active / fundraising open" : "Closed"}\n`;
        }
      }
      const context = [dealContext, custom_prompt].filter(Boolean).join("\n");
      if (!context.trim()) return void res.status(400).json({ error: "Provide a deal_id or custom_prompt." });

      const { generateSocialPlan } = await import("../social-plan-service");
      const { plan, model, shortfall } = await generateSocialPlan({
        context,
        days: Number(days) || 7,
        xPosts: Number(x_posts) || 0,
        linkedinPosts: Number(linkedin_posts) || 0,
      });
      res.json({ success: true, plan, model, warning: shortfall > 0 ? `AI produced ${shortfall} fewer post(s) than requested — regenerate if you want the full count.` : undefined });
    } catch (err: any) {
      logger.error({ err }, "Social plan generate failed");
      res.status(500).json({ error: err.message || "Failed to generate plan" });
    }
  });

  // ── Autopilot controls ────────────────────────────────────────────────────
  app.get("/api/crm/social/autopilot", requireAuth, async (_req: Request, res: Response) => {
    const enabled = ((await storage.getSetting("social_autopilot")) ?? "on") !== "off";
    const context = await storage.getSetting("social_autopilot_context");
    res.json({ enabled, context: context || null });
  });
  app.post("/api/crm/social/autopilot", requireAuth, async (req: Request, res: Response) => {
    const { enabled, context } = req.body as { enabled?: boolean; context?: string };
    if (typeof enabled === "boolean") await storage.setSetting("social_autopilot", enabled ? "on" : "off");
    if (typeof context === "string") await storage.setSetting("social_autopilot_context", context.trim());
    res.json({ success: true });
  });

  // ── POST /api/crm/social/plan/schedule ───────────────────────────────────
  // Persist reviewed plan items as scheduled posts; the background scheduler publishes them.
  app.post("/api/crm/social/plan/schedule", requireAuth, async (req: Request, res: Response) => {
    try {
      const { posts } = req.body as { posts: { platform: "twitter" | "linkedin"; content: string; scheduledFor: string }[] };
      if (!Array.isArray(posts) || posts.length === 0) return void res.status(400).json({ error: "posts array required" });
      if (posts.length > 60) return void res.status(400).json({ error: "Too many posts (max 60)" });

      const errors: string[] = [];
      posts.forEach((p, i) => {
        if (!p.content?.trim()) errors.push(`Post ${i + 1}: empty content`);
        if (p.platform !== "twitter" && p.platform !== "linkedin") errors.push(`Post ${i + 1}: invalid platform`);
        if (p.platform === "twitter" && p.content && p.content.length > 280) errors.push(`Post ${i + 1}: exceeds 280 characters`);
        const t = new Date(p.scheduledFor);
        if (isNaN(t.getTime())) errors.push(`Post ${i + 1}: invalid time`);
        else if (t.getTime() < Date.now() - 60_000) errors.push(`Post ${i + 1}: time is in the past`);
      });
      if (errors.length) return void res.status(400).json({ error: errors.join("; ") });

      const created = [];
      for (const p of posts) {
        const post = await storage.createSocialMediaPost({
          content: p.content.trim(),
          platforms: [p.platform],
          status: "scheduled",
          scheduledFor: new Date(p.scheduledFor),
        } as any);
        created.push(post);
      }
      res.json({ success: true, scheduled: created.length, posts: created });
    } catch (err: any) {
      logger.error({ err }, "Social plan schedule failed");
      res.status(500).json({ error: err.message || "Failed to schedule plan" });
    }
  });

  // ── GET /api/crm/social/queue ─────────────────────────────────────────────
  // Upcoming scheduled posts + recent history for the CRM queue view.
  app.get("/api/crm/social/queue", requireAuth, async (_req: Request, res: Response) => {
    try {
      const all = await storage.getAllSocialMediaPosts();
      const upcoming = all
        .filter((p: any) => p.status === "scheduled")
        .sort((a: any, b: any) => new Date(a.scheduledFor || 0).getTime() - new Date(b.scheduledFor || 0).getTime());
      const recent = all
        .filter((p: any) => p.status !== "scheduled")
        .sort((a: any, b: any) => new Date(b.postedAt || b.updatedAt || b.createdAt).getTime() - new Date(a.postedAt || a.updatedAt || a.createdAt).getTime())
        .slice(0, 50);
      res.json({ upcoming, recent });
    } catch (err: any) {
      logger.error({ err }, "Social queue fetch failed");
      res.status(500).json({ error: "Failed to fetch queue" });
    }
  });

  // ── DELETE /api/crm/social/queue/:id ─────────────────────────────────────
  app.delete("/api/crm/social/queue/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const post = await storage.getSocialMediaPostById(id);
      if (!post) return void res.status(404).json({ error: "Post not found" });
      if (post.status !== "scheduled" && post.status !== "draft" && post.status !== "failed") {
        return void res.status(400).json({ error: "Only scheduled, draft or failed posts can be removed" });
      }
      await storage.deleteSocialMediaPost(id);
      res.json({ success: true });
    } catch (err: any) {
      logger.error({ err }, "Social queue delete failed");
      res.status(500).json({ error: "Failed to delete post" });
    }
  });

  // ── POST /api/crm/social/post ─────────────────────────────────────────────
  // Publish generated copy directly to X (Twitter) and/or LinkedIn
  app.post("/api/crm/social/post", requireAuth, async (req: Request, res: Response) => {
    try {
      const { platform, content } = req.body as {
        platform: "x" | "linkedin";
        content: string;
      };

      if (!platform || !content) {
        return void res.status(400).json({ error: "platform and content are required" });
      }

      const { socialMediaService } = await import("../social-media-service");

      if (platform === "x") {
        const result = await socialMediaService.postToTwitter(content);
        return void res.json(result);
      }

      if (platform === "linkedin") {
        const result = await socialMediaService.postToLinkedIn(content);
        return void res.json(result);
      }

      return void res.status(400).json({ error: "platform must be 'x' or 'linkedin'" });
    } catch (err: any) {
      logger.error({ err }, "Social post failed");
      res.status(500).json({ success: false, error: err.message || "Failed to post" });
    }
  });

  // ── Campaign audience helpers ─────────────────────────────────────────────
  // Safety exclusions: never email unsubscribed, hard-bounced, or complained contacts.
  const SAFETY_EXCLUSIONS = sql`
    c.email IS NOT NULL AND c.email <> ''
    AND COALESCE(c.unsubscribed, false) = false
    AND COALESCE(c.bounce_status, 'none') <> 'hard'
    AND COALESCE(c.delivery_status, '') NOT IN ('bounced', 'complained')`;

  function buildSegmentConditions(opts: { dealSlug?: string; source?: string; engagedOnly?: boolean }) {
    const conds = [SAFETY_EXCLUSIONS];
    if (opts.dealSlug) {
      conds.push(sql`c.id IN (SELECT cd.contact_id FROM contact_deals cd JOIN deals d ON d.id = cd.deal_id WHERE d.slug = ${opts.dealSlug})`);
    }
    if (opts.source) {
      conds.push(sql`c.source = ${opts.source}`);
    }
    if (opts.engagedOnly) {
      conds.push(sql`c.id IN (
        SELECT es.contact_id FROM email_sends es
        JOIN email_events ee ON ee.email_send_id = es.id
        WHERE ee.event_type IN ('open', 'click'))`);
    }
    return sql.join(conds, sql` AND `);
  }

  const MAX_RECIPIENTS_HARD_CAP = 2000;

  // ── GET /api/crm/campaigns/audience-preview ──────────────────────────────
  // Preview how many contacts a segment would reach, and how many are excluded for safety.
  app.get("/api/crm/campaigns/audience-preview", requireAuth, async (req: Request, res: Response) => {
    try {
      const dealSlug = (req.query.dealSlug as string) || undefined;
      const source = (req.query.source as string) || undefined;
      const engagedOnly = req.query.engagedOnly === "true";
      if (!dealSlug && !source && !engagedOnly) {
        return void res.status(400).json({ error: "Provide at least one of dealSlug, source, engagedOnly" });
      }

      const where = buildSegmentConditions({ dealSlug, source, engagedOnly });
      const eligibleQ = await db.execute(sql`SELECT COUNT(*)::int AS count FROM contacts c WHERE ${where}`);

      // Same segment without safety exclusions, to show how many are being protected
      const rawConds = [sql`c.email IS NOT NULL AND c.email <> ''`];
      if (dealSlug) rawConds.push(sql`c.id IN (SELECT cd.contact_id FROM contact_deals cd JOIN deals d ON d.id = cd.deal_id WHERE d.slug = ${dealSlug})`);
      if (source) rawConds.push(sql`c.source = ${source}`);
      if (engagedOnly) rawConds.push(sql`c.id IN (SELECT es.contact_id FROM email_sends es JOIN email_events ee ON ee.email_send_id = es.id WHERE ee.event_type IN ('open', 'click'))`);
      const rawQ = await db.execute(sql`SELECT COUNT(*)::int AS count FROM contacts c WHERE ${sql.join(rawConds, sql` AND `)}`);

      const eligible = (eligibleQ.rows[0] as any).count as number;
      const total = (rawQ.rows[0] as any).count as number;
      res.json({ total, excluded: total - eligible, eligible, hardCap: MAX_RECIPIENTS_HARD_CAP });
    } catch (err: any) {
      logger.error({ err }, "Audience preview failed");
      res.status(500).json({ error: err.message || "Failed to preview audience" });
    }
  });

  // ── GET /api/crm/campaigns/sources ────────────────────────────────────────
  app.get("/api/crm/campaigns/sources", requireAuth, async (_req: Request, res: Response) => {
    try {
      const q = await db.execute(sql`SELECT source, COUNT(*)::int AS count FROM contacts WHERE source IS NOT NULL GROUP BY source ORDER BY count DESC LIMIT 50`);
      res.json(q.rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to load sources" });
    }
  });

  // ── POST /api/crm/campaigns ───────────────────────────────────────────────
  // Create campaign for a segment and send in the background (batched, capped, safety-filtered).
  app.post("/api/crm/campaigns", requireAuth, async (req: Request, res: Response) => {
    try {
      const { name, subject, htmlContent, dealSlug, source, engagedOnly, fromName, fromEmail, maxRecipients } = req.body;
      if (!name || !subject || !htmlContent) {
        return void res.status(400).json({ error: "name, subject, htmlContent are required" });
      }
      if (!dealSlug && !source && !engagedOnly) {
        return void res.status(400).json({ error: "Select an audience: a deal, a source, or engaged contacts" });
      }

      const apiKey = process.env.BREVO_API_KEY;
      if (!apiKey) return void res.status(503).json({ error: "BREVO_API_KEY not configured" });

      const cap = Math.min(Math.max(parseInt(maxRecipients, 10) || 500, 1), MAX_RECIPIENTS_HARD_CAP);
      const where = buildSegmentConditions({ dealSlug, source, engagedOnly: !!engagedOnly });
      const contactsQ = await db.execute(sql`
        SELECT c.id, c.email, c.first_name, c.last_name FROM contacts c
        WHERE ${where}
        ORDER BY c.created_at DESC
        LIMIT ${cap}`);
      const recipients = contactsQ.rows as Array<{ id: string; email: string; first_name: string | null; last_name: string | null }>;
      if (recipients.length === 0) {
        return void res.status(400).json({ error: "No eligible contacts match this segment (after removing unsubscribed/bounced)" });
      }

      const senderEmail = fromEmail || "dp@spartancapital.com.au";
      const senderName = fromName || "Spartan Capital Management";
      const campaign = await storage.createEmailCampaign({
        name,
        subject,
        htmlContent,
        fromName: senderName,
        fromEmail: senderEmail,
        status: "sending",
        totalRecipients: recipients.length,
      });

      // Send in background so the request returns immediately.
      // Each recipient is fully isolated: no single Brevo or DB failure can abort
      // the loop, and the campaign always reaches a terminal status via finally.
      void (async () => {
        let sent = 0; let failed = 0;
        const sendOne = async (c: { email: string; first_name: string | null; last_name: string | null }) => {
          const body = JSON.stringify({
            sender: { name: senderName, email: senderEmail },
            to: [{ email: c.email, name: `${c.first_name || ""} ${c.last_name || ""}`.trim() || c.email }],
            subject,
            htmlContent,
            textContent: htmlContent.replace(/<[^>]*>/g, ""),
          });
          let lastError = "";
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
                method: "POST",
                headers: { "api-key": apiKey, "Content-Type": "application/json" },
                body,
                signal: AbortSignal.timeout(15000),
              });
              if (resp.ok) return { ok: true as const };
              lastError = `Brevo HTTP ${resp.status}`;
              // Retry only rate limits / server errors; 4xx (bad address etc.) is final
              if (resp.status !== 429 && resp.status < 500) return { ok: false as const, error: lastError };
            } catch (e: any) {
              lastError = e?.message || "network error";
            }
            await new Promise(r => setTimeout(r, 2000 * (attempt + 1)));
          }
          return { ok: false as const, error: lastError };
        };

        try {
          for (const c of recipients) {
            let result: { ok: boolean; error?: string };
            try {
              result = await sendOne(c);
            } catch (e: any) {
              result = { ok: false, error: e?.message || "send error" };
            }
            if (result.ok) sent++; else failed++;
            await storage.createEmailSend({
              campaignId: campaign.id,
              contactId: c.id,
              status: result.ok ? "sent" : "failed",
              sentAt: result.ok ? new Date() : null,
              errorMessage: result.ok ? null : (result.error || "send error"),
            }).catch((e) => logger.error({ err: e, contactId: c.id }, "Failed to record email send"));
            await new Promise(r => setTimeout(r, 150));
          }
        } catch (e) {
          logger.error({ err: e, campaignId: campaign.id }, "Campaign send loop aborted unexpectedly");
        } finally {
          const finalStatus = sent > 0 ? "sent" : "failed";
          await storage.updateEmailCampaign(campaign.id, { status: finalStatus, sentAt: new Date(), delivered: sent }).catch((e) => logger.error({ err: e }, "Failed to finalize campaign status"));
          logger.info({ campaignId: campaign.id, sent, failed }, "CRM campaign send finished");
        }
      })();

      res.json({ success: true, campaignId: campaign.id, queued: recipients.length, sent: recipients.length, status: "sending" });
    } catch (err: any) {
      logger.error({ err }, "CRM campaign send failed");
      res.status(500).json({ error: err.message || "Failed to send campaign" });
    }
  });
}
