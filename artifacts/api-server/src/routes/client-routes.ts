import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import type { Express, Request, Response, NextFunction } from "express";
import { storage } from "../storage";
import { logger } from "../lib/logger";

// ── Password hashing (scrypt, no external deps) ──────────────────────────────
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

// ── Brute-force protection: max 5 failed attempts per IP/email per 15 min ────
const failedAttempts = new Map<string, { count: number; firstAt: number }>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function isRateLimited(key: string): boolean {
  const entry = failedAttempts.get(key);
  if (!entry) return false;
  if (Date.now() - entry.firstAt > WINDOW_MS) {
    failedAttempts.delete(key);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(key: string): void {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || now - entry.firstAt > WINDOW_MS) {
    failedAttempts.set(key, { count: 1, firstAt: now });
  } else {
    entry.count++;
  }
  // Prevent unbounded growth
  if (failedAttempts.size > 10000) {
    for (const [k, v] of failedAttempts) {
      if (now - v.firstAt > WINDOW_MS) failedAttempts.delete(k);
    }
  }
}

function clearFailures(key: string): void {
  failedAttempts.delete(key);
}

// ── Middleware: require an active client session, attach permitted deals ─────
async function requireClient(req: Request, res: Response, next: NextFunction) {
  try {
    const clientUserId = req.session?.clientUserId;
    if (!clientUserId) return void res.status(401).json({ error: "Unauthorized" });
    const user = await storage.getClientUserById(clientUserId);
    if (!user || !user.active) {
      req.session.clientUserId = undefined;
      return void res.status(401).json({ error: "Unauthorized" });
    }
    const permittedDeals = await storage.getClientUserDeals(user.id);
    (req as any).clientUser = user;
    (req as any).permittedDeals = permittedDeals;
    next();
  } catch (err) {
    logger.error({ err }, "Client auth middleware failed");
    res.status(500).json({ error: "Auth check failed" });
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.session?.isAdmin) return next();
  res.status(401).json({ error: "Unauthorized" });
}

async function sessionPayload(userId: string) {
  const user = await storage.getClientUserById(userId);
  if (!user || !user.active) return { authenticated: false as const };
  const deals = await storage.getClientUserDeals(user.id);
  return {
    authenticated: true as const,
    email: user.email,
    name: user.name,
    deals: deals.map((d) => ({ dealName: d.name, dealSlug: d.slug })),
  };
}

export function registerClientRoutes(app: Express): void {
  // ── POST /api/investors/enquiry — public lead capture for the Spartan Capital landing page ──
  app.post("/api/investors/enquiry", async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const str = (v: unknown, max: number): string | null => {
        if (typeof v !== "string") return null;
        const t = v.trim();
        return t ? t.slice(0, max) : null;
      };

      // Ignore the legacy "website" trap: browser autofill can populate it.
      // Validation and per-IP/email rate limits below protect this endpoint.
      // Never report success before the enquiry is persisted.

      const email = str(body.email, 254)?.toLowerCase() ?? null;
      const name = str(body.name, 200);
      const phone = str(body.phone, 50);
      const company = str(body.company, 200);
      const message = str(body.message, 2000);
      const dealSlug = str(body.dealSlug, 100);

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return void res.status(400).json({ error: "A valid email address is required" });
      }
      if (!name) return void res.status(400).json({ error: "Name is required" });

      // Rate limit: max 5 submissions per IP / email per 15 minutes
      const clientIp = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "unknown";
      const rateKeys = [`enq:ip:${clientIp}`, `enq:email:${email}`];
      if (rateKeys.some(isRateLimited)) {
        return void res.status(429).json({ error: "Too many submissions. Please try again later." });
      }
      rateKeys.forEach(recordFailure);

      // An explicitly supplied unknown deal slug is a client error
      let deal: { id: string; slug: string } | null = null;
      if (dealSlug) {
        const found = await storage.getDealBySlug(dealSlug);
        if (!found) return void res.status(400).json({ error: "Unknown deal" });
        deal = found;
      }

      // Persist contact and deal tag before reporting success
      const contact = await storage.upsertContactFromLead({
        email,
        firstName: name.split(" ")[0] || null,
        lastName: name.split(" ").slice(1).join(" ") || null,
        phone,
        company,
        country: null,
        city: null,
      });
      if (deal) await storage.tagContactWithDeal(contact.id, deal.id, "form-investors-landing");

      // Persist the enquiry itself (incl. message) in the investor enquiries log
      await storage.createInvestorEnquiry({
        name,
        email,
        phone: phone ?? "Not provided",
        investmentAmount: "Not specified",
        message,
        referralSource: deal ? `spartan-capital-landing:${deal.slug}` : "spartan-capital-landing",
      } as any);

      // Fire-and-forget admin notification email
      import("../email-service")
        .then(({ sendEnquiryNotificationEmail }) =>
          sendEnquiryNotificationEmail({
            name,
            email,
            phone: phone ?? "Not provided",
            investmentAmount: "Not specified",
            message,
            opportunity: deal?.slug === "vtnam-sports"
              ? "vtnam"
              : deal?.slug === "ethereal-ai"
                ? "ethereal"
                : "spartan",
          }),
        )
        .then((sent) => {
          if (!sent) logger.error("Investors enquiry saved but notification delivery failed");
        })
        .catch((err) => logger.error({ err }, "Investors enquiry notification email failed"));

      // Downstream Brevo sync is fire-and-forget (idempotent re-upsert + tag inside)
      if (deal) {
        const { upsertLeadCentral } = await import("./crm-routes");
        upsertLeadCentral({
          email,
          name,
          phone,
          company,
          dealSlug: deal.slug,
          source: "form-investors-landing",
        }).catch((err) => logger.error({ err, email }, "Investors enquiry Brevo sync failed"));
      }

      res.json({ success: true });
    } catch (err) {
      logger.error({ err }, "Investors enquiry failed");
      res.status(500).json({ error: "Failed to submit enquiry" });
    }
  });

  // ── POST /api/client/login ──────────────────────────────────────────────────
  app.post("/api/client/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body || {};
      if (!email || !password) return void res.status(400).json({ error: "email and password are required" });

      const clientIp = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "unknown";
      const rateKeys = [`ip:${clientIp}`, `email:${String(email).toLowerCase().trim()}`];
      if (rateKeys.some(isRateLimited)) {
        return void res.status(429).json({ error: "Too many failed login attempts. Please try again in 15 minutes." });
      }

      const user = await storage.getClientUserByEmail(email);
      if (!user || !user.active || !verifyPassword(password, user.passwordHash)) {
        rateKeys.forEach(recordFailure);
        return void res.status(401).json({ error: "Invalid email or password" });
      }
      rateKeys.forEach(clearFailures);
      // Regenerate the session to prevent session fixation
      req.session.regenerate(async (regenErr) => {
        if (regenErr) {
          logger.error({ err: regenErr }, "Client session regenerate failed");
          return void res.status(500).json({ error: "Session error" });
        }
        req.session.clientUserId = user.id;
        await storage.updateClientUser(user.id, { lastLoginAt: new Date() });
        req.session.save(async (err) => {
          if (err) {
            logger.error({ err }, "Client session save failed");
            return void res.status(500).json({ error: "Session save failed" });
          }
          res.json(await sessionPayload(user.id));
        });
      });
    } catch (err) {
      logger.error({ err }, "Client login failed");
      res.status(500).json({ error: "Login failed" });
    }
  });

  // ── POST /api/client/logout ─────────────────────────────────────────────────
  app.post("/api/client/logout", (req: Request, res: Response) => {
    req.session.clientUserId = undefined;
    req.session.save(() => res.json({ authenticated: false }));
  });

  // ── GET /api/client/session ─────────────────────────────────────────────────
  app.get("/api/client/session", async (req: Request, res: Response) => {
    try {
      const id = req.session?.clientUserId;
      if (!id) return void res.json({ authenticated: false });
      res.json(await sessionPayload(id));
    } catch (err) {
      logger.error({ err }, "Client session check failed");
      res.status(500).json({ error: "Session check failed" });
    }
  });

  // ── GET /api/client/stats ───────────────────────────────────────────────────
  app.get("/api/client/stats", requireClient, async (req: Request, res: Response) => {
    try {
      const dealIds = ((req as any).permittedDeals as Array<{ id: string }>).map((d) => d.id);
      const stats = await storage.getClientScopedStats(dealIds);
      res.json({ ...stats, totalLeads: stats.totalLeads });
    } catch (err) {
      logger.error({ err }, "Client stats failed");
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // ── GET /api/client/contacts ────────────────────────────────────────────────
  app.get("/api/client/contacts", requireClient, async (req: Request, res: Response) => {
    try {
      const dealIds = ((req as any).permittedDeals as Array<{ id: string }>).map((d) => d.id);
      const { dealSlug, search } = req.query as Record<string, string>;
      const limit = Math.min(parseInt((req.query.limit as string) || "50", 10) || 50, 200);
      const offset = parseInt((req.query.offset as string) || "0", 10) || 0;
      const result = await storage.getClientScopedContacts({ dealIds, dealSlug, search, limit, offset });
      res.json(result);
    } catch (err) {
      logger.error({ err }, "Client contacts fetch failed");
      res.status(500).json({ error: "Failed to fetch contacts" });
    }
  });

  // ── GET /api/client/contacts/:id ────────────────────────────────────────────
  app.get("/api/client/contacts/:id", requireClient, async (req: Request, res: Response) => {
    try {
      const dealIds = ((req as any).permittedDeals as Array<{ id: string }>).map((d) => d.id);
      const contactId = req.params.id as string;
      const found = await storage.getClientScopedContactById(dealIds, contactId);
      if (!found) return void res.status(404).json({ error: "Not found" });
      res.json(found);
    } catch (err) {
      logger.error({ err }, "Client contact fetch failed");
      res.status(500).json({ error: "Failed to fetch contact" });
    }
  });

  // ═══ Master-admin management of client accounts ══════════════════════════════

  // ── GET /api/crm/client-users ───────────────────────────────────────────────
  app.get("/api/crm/client-users", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const rows = await storage.getAllClientUsers();
      res.json(rows.map(({ passwordHash: _ph, ...u }) => u));
    } catch (err) {
      logger.error({ err }, "Client users fetch failed");
      res.status(500).json({ error: "Failed to fetch client users" });
    }
  });

  // ── POST /api/crm/client-users ──────────────────────────────────────────────
  app.post("/api/crm/client-users", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { email, password, name, dealSlugs } = req.body || {};
      if (!email || !password || !Array.isArray(dealSlugs)) {
        return void res.status(400).json({ error: "email, password and dealSlugs are required" });
      }
      if (password.length < 8) return void res.status(400).json({ error: "Password must be at least 8 characters" });
      const existing = await storage.getClientUserByEmail(email);
      if (existing) return void res.status(400).json({ error: "An account with this email already exists" });

      const dealIds: string[] = [];
      for (const slug of dealSlugs) {
        const deal = await storage.getDealBySlug(slug);
        if (!deal) return void res.status(400).json({ error: `Unknown deal: ${slug}` });
        dealIds.push(deal.id);
      }

      const user = await storage.createClientUser({ email, passwordHash: hashPassword(password), name: name ?? null });
      await storage.setClientUserDeals(user.id, dealIds);
      const deals = await storage.getClientUserDeals(user.id);
      const { passwordHash: _ph, ...safe } = user;
      res.json({ ...safe, deals: deals.map((d) => ({ dealName: d.name, dealSlug: d.slug })) });
    } catch (err) {
      logger.error({ err }, "Client user create failed");
      res.status(500).json({ error: "Failed to create client user" });
    }
  });

  // ── PATCH /api/crm/client-users/:id ─────────────────────────────────────────
  app.patch("/api/crm/client-users/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const existing = await storage.getClientUserById(id);
      if (!existing) return void res.status(404).json({ error: "Not found" });

      const { password, name, active, dealSlugs } = req.body || {};
      const patch: any = {};
      if (typeof name === "string") patch.name = name;
      if (typeof active === "boolean") patch.active = active;
      if (typeof password === "string" && password.length > 0) {
        if (password.length < 8) return void res.status(400).json({ error: "Password must be at least 8 characters" });
        patch.passwordHash = hashPassword(password);
      }
      if (Object.keys(patch).length > 0) await storage.updateClientUser(id, patch);

      if (Array.isArray(dealSlugs)) {
        const dealIds: string[] = [];
        for (const slug of dealSlugs) {
          const deal = await storage.getDealBySlug(slug);
          if (!deal) return void res.status(400).json({ error: `Unknown deal: ${slug}` });
          dealIds.push(deal.id);
        }
        await storage.setClientUserDeals(id, dealIds);
      }

      const updated = await storage.getClientUserById(id);
      const deals = await storage.getClientUserDeals(id);
      const { passwordHash: _ph, ...safe } = updated!;
      res.json({ ...safe, deals: deals.map((d) => ({ dealName: d.name, dealSlug: d.slug })) });
    } catch (err) {
      logger.error({ err }, "Client user update failed");
      res.status(500).json({ error: "Failed to update client user" });
    }
  });

  // ── DELETE /api/crm/client-users/:id ────────────────────────────────────────
  app.delete("/api/crm/client-users/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      await storage.deleteClientUser(req.params.id as string);
      res.json({ success: true });
    } catch (err) {
      logger.error({ err }, "Client user delete failed");
      res.status(500).json({ error: "Failed to delete client user" });
    }
  });
}
