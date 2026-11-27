/**
 * Ethereal.AI investor portal routes — /api/ethereal/*
 *
 * Mirrors the Spartan Capital pitch deck pattern but scoped to the
 * Ethereal.AI product (enquiries, pitch deck requests, SSE revocation).
 */

import { type Express, type Request, type Response } from "express";
import crypto from "crypto";
import path from "path";
import fs from "fs";
import { storage } from "../storage";
import { upsertLeadCentral } from "./crm-routes";
import { logger } from "../lib/logger";
import { normalizePhone } from "../lib/phone";
import { sendEtherealInvestorAccessEmail, sendEtherealEnquiryNotification, sendEtherealKycInviteEmail, sendEtherealNdaEmail, sendEtherealPitchDeckRequestNotification } from "../email-service";

// Resolve PDF path relative to the compiled bundle (dist/) at runtime
const DATA_ROOM_PDF = path.join(__dirname, "../assets/ethereal/investment-overview.pdf");

const ETHEREAL_TOKEN_TTL_DAYS = 7;

/** Returns an ISO date string N days from now. */
function daysFromNow(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

/** Build the access URL for the Ethereal pitch deck from the incoming request. */
function buildAccessUrl(req: Request, token: string): string {
  const host = req.get("host") ?? "";
  const protocol = req.get("x-forwarded-proto") ?? req.protocol ?? "https";
  // The Ethereal app lives at /ethereal-ai/pitch-deck relative to the proxy root
  return `${protocol}://${host}/ethereal-ai/pitch-deck?token=${token}`;
}

function buildKycUrl(req: Request, token: string): string {
  const host = req.get("host") ?? "";
  const protocol = req.get("x-forwarded-proto") ?? req.protocol ?? "https";
  return `${protocol}://${host}/ethereal-ai/kyc?token=${token}`;
}

export function createEtherealSSEHandlers() {
  const sseClients = new Map<string, Set<Response>>();

  function pushRevokedEvent(token: string): void {
    const clients = sseClients.get(token);
    if (!clients) return;
    for (const client of clients) {
      try {
        client.write("event: revoked\ndata: {}\n\n");
        client.end();
      } catch { /* already closed */ }
    }
    sseClients.delete(token);
  }

  async function handleEtherealEvents(req: Request, res: Response): Promise<void> {
    const token = req.query.token as string;
    if (!token) { res.status(400).end(); return; }
    try {
      const pitchReq = await storage.getEtherealPitchDeckRequestByToken(token);
      if (!pitchReq || pitchReq.status !== "approved") { res.status(403).end(); return; }
    } catch { res.status(500).end(); return; }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    if (!sseClients.has(token)) sseClients.set(token, new Set());
    sseClients.get(token)!.add(res);
    res.write("event: connected\ndata: {}\n\n");

    const heartbeat = setInterval(() => res.write(": heartbeat\n\n"), 30_000);
    req.on("close", () => {
      clearInterval(heartbeat);
      const set = sseClients.get(token);
      if (set) { set.delete(res); if (!set.size) sseClients.delete(token); }
    });
  }

  async function handleRevokeEtherealPitchDeck(
    req: Request<{ id: string }>,
    res: Response,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const existing = await storage.getEtherealPitchDeckRequestById(id);
      if (!existing) { res.status(404).json({ error: "Request not found" }); return; }
      if (existing.status !== "approved") {
        res.status(400).json({ error: "Only approved requests can be revoked" }); return;
      }
      if (existing.accessToken) pushRevokedEvent(existing.accessToken);
      const updated = await storage.updateEtherealPitchDeckRequest(id, {
        status: "revoked",
        accessToken: null,
        reviewedAt: new Date(),
      });
      res.json({ success: true, request: updated });
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck revoke failed");
      res.status(500).json({ error: "Failed to revoke access" });
    }
  }

  return { handleEtherealEvents, handleRevokeEtherealPitchDeck, pushRevokedEvent, sseClients };
}

// ── Auth guard ────────────────────────────────────────────────────────────────
function requireAuth(req: Request, res: Response, next: () => void): void {
  if ((req.session as any)?.isAdmin) return next();
  res.status(401).json({ error: "Unauthorized" });
}

// ── Route registration ────────────────────────────────────────────────────────
export function registerEtherealRoutes(app: Express): void {
  const { handleEtherealEvents, handleRevokeEtherealPitchDeck } = createEtherealSSEHandlers();

  // ── Public: submit interest enquiry ──────────────────────────────────────
  app.post("/api/ethereal/enquiry", async (req: Request, res: Response) => {
    try {
      const { name, email, phone, investmentAmount, message, browserType, country, city, referralSource, utmSource, utmMedium, utmCampaign, referrer } = req.body;
      if (!name || !email || !phone || !investmentAmount) {
        res.status(400).json({ error: "name, email, phone and investmentAmount are required" });
        return;
      }
      const enquiry = await storage.createEtherealEnquiry({
        name,
        email,
        phone,
        investmentAmount,
        message: message ?? null,
        browserType: browserType ?? null,
        country: country ?? null,
        city: city ?? null,
        referralSource: referralSource ?? null,
        utmSource: utmSource ?? null,
        utmMedium: utmMedium ?? null,
        utmCampaign: utmCampaign ?? null,
        referrer: referrer ?? null,
      });
      // Fire-and-forget: admin notification + central contacts/deal tag
      sendEtherealEnquiryNotification({ name, email, phone, investmentAmount, message }).catch(
        (err) => logger.error({ err }, "Ethereal enquiry notification failed")
      );
      upsertLeadCentral({ email, name, phone: phone ?? null, investmentAmount: investmentAmount ?? null, country: country ?? null, city: city ?? null, dealSlug: "ethereal-ai", source: "form-enquiry" }).catch(() => {});
      res.status(201).json({ success: true, id: enquiry.id });
    } catch (err: any) {
      logger.error({ err }, "Ethereal enquiry creation failed");
      res.status(500).json({ error: "Failed to submit enquiry" });
    }
  });

  // ── Admin: list all enquiries ─────────────────────────────────────────────
  app.get("/api/ethereal/enquiries/count", async (_req: Request, res: Response) => {
    try {
      const enquiries = await storage.getAllEtherealEnquiries();
      res.json({ count: enquiries.length });
    } catch (err: any) {
      logger.error({ err }, "Ethereal enquiry count failed");
      res.status(500).json({ error: "Failed to get count" });
    }
  });

  app.get("/api/ethereal/enquiries", requireAuth, async (_req: Request, res: Response) => {
    try {
      const enquiries = await storage.getAllEtherealEnquiries();
      res.json(enquiries);
    } catch (err: any) {
      logger.error({ err }, "Ethereal enquiries fetch failed");
      res.status(500).json({ error: "Failed to fetch enquiries" });
    }
  });

  // ── Admin: delete enquiry ─────────────────────────────────────────────────
  app.delete("/api/ethereal/enquiry/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      await storage.deleteEtherealEnquiry(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      logger.error({ err }, "Ethereal enquiry delete failed");
      res.status(500).json({ error: "Failed to delete enquiry" });
    }
  });

  // ── Public: check pitch deck request status by email ─────────────────────
  app.get("/api/ethereal/pitch-deck/status", async (req: Request, res: Response) => {
    try {
      const email = req.query.email as string;
      if (!email) { res.json({ status: null }); return; }
      const existing = await storage.getEtherealPitchDeckRequestByEmail(email);
      if (!existing) { res.json({ status: null }); return; }
      res.json({ status: existing.status });
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck status check failed");
      res.status(500).json({ error: "Failed to check status" });
    }
  });

  // ── Public: submit pitch deck access request ──────────────────────────────
  app.post("/api/ethereal/pitch-deck/request", async (req: Request, res: Response) => {
    try {
      const { company, message } = req.body;
      const name = String(req.body.name ?? req.body.fullName ?? "").trim();
      const email = String(req.body.email ?? "").trim().toLowerCase();
      if (!name || !email) {
        res.status(400).json({ error: "name and email are required" });
        return;
      }
      const phoneResult = normalizePhone(req.body.phone);
      if (!phoneResult.ok) {
        res.status(400).json({ error: phoneResult.error });
        return;
      }
      const phone = phoneResult.phone;
      // Check for existing request
      const existing = await storage.getEtherealPitchDeckRequestByEmail(email);
      if (existing) {
        res.status(409).json({ error: "A request already exists for this email", status: existing.status });
        return;
      }
      const request = await storage.createEtherealPitchDeckRequest({ name, email, phone, company: company ?? null, message: message ?? null });
      // Confirm that an email provider accepted the admin notification before
      // reporting delivery. The request remains saved even if email is down.
      const adminNotificationSent = await sendEtherealPitchDeckRequestNotification({ name, email, phone, company, message });
      if (!adminNotificationSent) {
        logger.error({ requestId: request.id, email }, "Ethereal pitch deck request saved but admin notification was not delivered");
      }
      upsertLeadCentral({ email, name, phone, company: company ?? null, dealSlug: "ethereal-ai", source: "form-pitch-deck" }).catch(() => {});
      res.status(201).json({ success: true, id: request.id, adminNotificationSent });
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck request creation failed");
      res.status(500).json({ error: "Failed to submit request" });
    }
  });

  // ── Public: verify token ──────────────────────────────────────────────────
  app.get("/api/ethereal/pitch-deck/verify", async (req: Request, res: Response) => {
    try {
      const token = req.query.token as string;
      if (!token) { res.json({ valid: false }); return; }
      const pitchReq = await storage.getEtherealPitchDeckRequestByToken(token);
      if (!pitchReq || pitchReq.status !== "approved") { res.json({ valid: false }); return; }
      if (pitchReq.tokenExpiresAt && pitchReq.tokenExpiresAt < new Date()) {
        res.json({ valid: false, expired: true }); return;
      }
      res.json({ valid: true, name: pitchReq.name });
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck token verify failed");
      res.status(500).json({ error: "Failed to verify token" });
    }
  });

  // ── Public: log slide view ────────────────────────────────────────────────
  app.post("/api/ethereal/pitch-deck/view", async (req: Request, res: Response) => {
    try {
      const { token, slideIndex, timeSpentSeconds } = req.body;
      if (!token || slideIndex === undefined || slideIndex === null) {
        res.status(400).json({ error: "token and slideIndex are required" });
        return;
      }
      const pitchReq = await storage.getEtherealPitchDeckRequestByToken(token);
      if (!pitchReq || pitchReq.status !== "approved") {
        res.status(403).json({ error: "Invalid or revoked token" });
        return;
      }
      if (pitchReq.tokenExpiresAt && new Date(pitchReq.tokenExpiresAt) < new Date()) {
        res.status(403).json({ error: "Token expired" });
        return;
      }
      await storage.createEtherealPitchDeckView({
        token,
        slideIndex: Number(slideIndex),
        timeSpentSeconds: timeSpentSeconds != null ? Number(timeSpentSeconds) : null,
      });
      res.json({ ok: true });
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck view log failed");
      res.status(500).json({ error: "Failed to log view" });
    }
  });

  // ── Public: SSE revocation stream ────────────────────────────────────────
  app.get("/api/ethereal/pitch-deck/events", handleEtherealEvents);

  // ── Admin: list all pitch deck requests ──────────────────────────────────
  app.get("/api/ethereal/pitch-deck/requests", requireAuth, async (_req: Request, res: Response) => {
    try {
      const requests = await storage.getAllEtherealPitchDeckRequests();
      res.json(requests);
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck requests fetch failed");
      res.status(500).json({ error: "Failed to fetch requests" });
    }
  });

  // ── Admin: approve ────────────────────────────────────────────────────────
  app.post("/api/ethereal/pitch-deck/approve/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const existing = await storage.getEtherealPitchDeckRequestById(id);
      if (!existing) { res.status(404).json({ error: "Request not found" }); return; }
      if (existing.status === "approved") {
        res.json({ alreadyApproved: true, request: existing });
        return;
      }
      const token = crypto.randomBytes(32).toString("hex");
      const tokenExpiresAt = daysFromNow(ETHEREAL_TOKEN_TTL_DAYS);
      const result = await storage.approveEtherealIfPending(id, {
        accessToken: token,
        tokenExpiresAt,
        reviewedAt: new Date(),
      });
      if (!result) { res.status(404).json({ error: "Request not found" }); return; }
      if (!result.claimed) { res.json({ alreadyApproved: true, request: result.row }); return; }

      const accessUrl = buildAccessUrl(req, result.row.accessToken!);
      const expiryDate = result.row.tokenExpiresAt?.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }) ?? "";
      const emailSent = await sendEtherealInvestorAccessEmail({
        to: result.row.email,
        name: result.row.name,
        accessUrl,
        expiryDate,
      });
      await storage.updateEtherealPitchDeckRequest(id, { emailSent });

      logger.info({ id, email: result.row.email, emailSent }, "Ethereal pitch deck approved");
      res.json({ success: true, token: result.row.accessToken, emailSent, name: result.row.name, email: result.row.email, request: result.row });
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck approve failed");
      res.status(500).json({ error: "Failed to approve request" });
    }
  });

  // ── Admin: send mutual NDA before approval ────────────────────────────────
  app.post("/api/ethereal/pitch-deck/send-nda/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const existing = await storage.getEtherealPitchDeckRequestById(id);
      if (!existing) { res.status(404).json({ error: "Request not found" }); return; }
      if (existing.status !== "pending" && existing.status !== "nda_sent") {
        res.status(400).json({ error: "NDA can only be sent for pending requests" });
        return;
      }
      const emailSent = await sendEtherealNdaEmail({ to: existing.email, name: existing.name });
      if (!emailSent) {
        res.status(502).json({ error: "NDA email was not delivered" });
        return;
      }
      const updated = await storage.updateEtherealPitchDeckRequest(id, {
        status: "nda_sent",
        reviewedAt: new Date(),
      });
      logger.info({ id, email: existing.email }, "Ethereal NDA sent");
      res.json({ success: true, request: updated });
    } catch (err: any) {
      logger.error({ err }, "Ethereal NDA send failed");
      res.status(500).json({ error: "Failed to send NDA" });
    }
  });

  // ── Admin: confirm signed NDA and invite investor to AML/KYC ──────────────
  app.post("/api/ethereal/pitch-deck/start-kyc/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const existing = await storage.getEtherealPitchDeckRequestById(req.params.id);
      if (!existing) { res.status(404).json({ error: "Request not found" }); return; }
      if (existing.status !== "pending" && existing.status !== "nda_sent" && existing.status !== "kyc_pending") {
        res.status(400).json({ error: "AML/KYC cannot be started for this request" });
        return;
      }
      const accessToken = existing.accessToken ?? crypto.randomBytes(32).toString("hex");
      const tokenExpiresAt = daysFromNow(ETHEREAL_TOKEN_TTL_DAYS);
      const emailSent = await sendEtherealKycInviteEmail({
        to: existing.email,
        name: existing.name,
        kycUrl: buildKycUrl(req, accessToken),
      });
      if (!emailSent) { res.status(502).json({ error: "AML/KYC invitation was not delivered" }); return; }
      const updated = await storage.updateEtherealPitchDeckRequest(existing.id, {
        status: "kyc_pending",
        accessToken,
        tokenExpiresAt,
        reviewedAt: new Date(),
      });
      res.json({ success: true, request: updated });
    } catch (err: any) {
      logger.error({ err }, "Ethereal AML/KYC invitation failed");
      res.status(500).json({ error: "Failed to send AML/KYC invitation" });
    }
  });

  // ── Investor: verify AML/KYC invitation ──────────────────────────────────
  app.get("/api/ethereal/kyc/verify", async (req: Request, res: Response) => {
    try {
      const token = String(req.query.token ?? "");
      const pitchReq = token ? await storage.getEtherealPitchDeckRequestByToken(token) : undefined;
      const valid = !!pitchReq
        && (pitchReq.status === "kyc_pending" || pitchReq.status === "kyc_submitted")
        && (!pitchReq.tokenExpiresAt || pitchReq.tokenExpiresAt >= new Date());
      res.json(valid
        ? { valid: true, name: pitchReq!.name, email: pitchReq!.email, phone: pitchReq!.phone, submitted: pitchReq!.status === "kyc_submitted" }
        : { valid: false });
    } catch (err: any) {
      logger.error({ err }, "Ethereal AML/KYC token verification failed");
      res.status(500).json({ error: "Failed to verify AML/KYC invitation" });
    }
  });

  // ── Investor: submit AML/KYC form ────────────────────────────────────────
  app.post("/api/ethereal/kyc/submit", async (req: Request, res: Response) => {
    try {
      const token = String(req.body.token ?? "");
      const pitchReq = token ? await storage.getEtherealPitchDeckRequestByToken(token) : undefined;
      if (!pitchReq || pitchReq.status !== "kyc_pending" || (pitchReq.tokenExpiresAt && pitchReq.tokenExpiresAt < new Date())) {
        res.status(403).json({ error: "Invalid or expired AML/KYC invitation" });
        return;
      }
      const fields = ["applicant1Name", "addressStreet", "addressCity", "addressCountry", "addressPostcode"] as const;
      const kycData: Record<string, unknown> = {};
      for (const field of fields) {
        const value = String(req.body[field] ?? "").trim();
        if (!value) { res.status(400).json({ error: `${field} is required` }); return; }
        kycData[field] = value;
      }
      if (req.body.declarationAccepted !== true) {
        res.status(400).json({ error: "The AML/KYC declaration must be accepted" });
        return;
      }
      Object.assign(kycData, {
        applicant2Name: String(req.body.applicant2Name ?? "").trim() || null,
        addressState: String(req.body.addressState ?? "").trim() || null,
        tfnAbnApplicant1: String(req.body.tfnAbnApplicant1 ?? "").trim() || null,
        tfnAbnApplicant2: String(req.body.tfnAbnApplicant2 ?? "").trim() || null,
        phone: pitchReq.phone,
        email: pitchReq.email,
        declarationAccepted: true,
        passportPath: String(req.body.passportPath ?? "").trim() || null,
        driversLicensePath: String(req.body.driversLicensePath ?? "").trim() || null,
      });
      if (!kycData.passportPath && !kycData.driversLicensePath) {
        res.status(400).json({ error: "At least one identity document is required" });
        return;
      }
      const updated = await storage.updateEtherealPitchDeckRequest(pitchReq.id, {
        status: "kyc_submitted",
        kycData,
        kycSubmittedAt: new Date(),
      });
      res.json({ success: true, requestId: updated.id });
    } catch (err: any) {
      logger.error({ err }, "Ethereal AML/KYC submission failed");
      res.status(500).json({ error: "Failed to submit AML/KYC form" });
    }
  });

  // ── Admin: deny ───────────────────────────────────────────────────────────
  app.post("/api/ethereal/pitch-deck/deny/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const existing = await storage.getEtherealPitchDeckRequestById(id);
      if (!existing) { res.status(404).json({ error: "Request not found" }); return; }
      const updated = await storage.updateEtherealPitchDeckRequest(id, {
        status: "denied",
        reviewedAt: new Date(),
      });
      res.json({ success: true, request: updated });
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck deny failed");
      res.status(500).json({ error: "Failed to deny request" });
    }
  });

  // ── Admin: revoke ─────────────────────────────────────────────────────────
  app.post("/api/ethereal/pitch-deck/revoke/:id", requireAuth, handleRevokeEtherealPitchDeck);

  // ── Admin: extend access ─────────────────────────────────────────────────
  app.post("/api/ethereal/pitch-deck/extend/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const existing = await storage.getEtherealPitchDeckRequestById(id);
      if (!existing) { res.status(404).json({ error: "Request not found" }); return; }
      if (existing.status !== "approved" || !existing.accessToken) {
        res.status(400).json({ error: "Only approved requests with an active link can be extended" });
        return;
      }

      // "Extend 7 days" means seven extra days from the existing expiry — not
      // a reset to seven days from now. Keep the active investor link valid.
      const now = new Date();
      const baseExpiry = existing.tokenExpiresAt && existing.tokenExpiresAt > now
        ? existing.tokenExpiresAt
        : now;
      const tokenExpiresAt = new Date(baseExpiry.getTime() + ETHEREAL_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
      const updated = await storage.updateEtherealPitchDeckRequest(id, {
        tokenExpiresAt,
      });
      logger.info({ id, email: updated.email, tokenExpiresAt }, "Ethereal pitch deck access extended");
      res.json({ success: true, tokenExpiresAt, request: updated });
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck extend failed");
      res.status(500).json({ error: "Failed to extend access" });
    }
  });

  // ── Admin: resend email ───────────────────────────────────────────────────
  app.post("/api/ethereal/pitch-deck/resend/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const existing = await storage.getEtherealPitchDeckRequestById(id);
      if (!existing) { res.status(404).json({ error: "Request not found" }); return; }
      if (existing.status !== "approved" || !existing.accessToken) {
        res.status(400).json({ error: "Access must be approved before resending email" }); return;
      }
      const accessUrl = buildAccessUrl(req, existing.accessToken);
      const expiryDate = existing.tokenExpiresAt?.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }) ?? "";
      const emailSent = await sendEtherealInvestorAccessEmail({
        to: existing.email,
        name: existing.name,
        accessUrl,
        expiryDate,
      });
      if (emailSent) await storage.updateEtherealPitchDeckRequest(id, { emailSent: true });
      res.json({ success: emailSent });
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck resend failed");
      res.status(500).json({ error: "Failed to resend email" });
    }
  });

  // ── Investor: download current Hall 1 Investment Overview PDF ────────────
  // Token-gated: only approved, non-expired, non-revoked investors may download.
  // Development-only: lets the admin check the download from the private deck preview (no investor token).
  if (process.env.NODE_ENV !== "production") {
    app.get("/api/ethereal/data-room/investment-overview-preview", (_req: Request, res: Response) => {
      if (!fs.existsSync(DATA_ROOM_PDF)) { res.status(404).json({ error: "Document not found" }); return; }
      res.download(DATA_ROOM_PDF, "Ethereal-AI-Investment-Overview.pdf");
    });
  }

  app.get("/api/ethereal/data-room/investment-overview", async (req: Request, res: Response) => {
    const token = req.query.token as string;
    if (!token) { res.status(401).json({ error: "Token required" }); return; }
    try {
      const pitchReq = await storage.getEtherealPitchDeckRequestByToken(token);
      if (!pitchReq || pitchReq.status !== "approved") {
        res.status(403).json({ error: "Access denied" }); return;
      }
      if (pitchReq.tokenExpiresAt && new Date(pitchReq.tokenExpiresAt) < new Date()) {
        res.status(403).json({ error: "Access link has expired" }); return;
      }
      if (!fs.existsSync(DATA_ROOM_PDF)) {
        logger.error({ path: DATA_ROOM_PDF }, "Data room PDF not found on disk");
        res.status(404).json({ error: "Document not found" }); return;
      }
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", 'attachment; filename="Ethereal-AI-Investment-Overview.pdf"');
      res.setHeader("Cache-Control", "no-store");
      const stream = fs.createReadStream(DATA_ROOM_PDF);
      // Log only after the HTTP response is fully delivered to the client.
      // "finish" fires when the response has been flushed; "close" fires for all
      // response completions (including client disconnects). We only want to count
      // a download when writableFinished is true at close time.
      res.on("close", () => {
        if (!res.writableFinished) return; // client disconnected before transfer completed
        storage.logEtherealDataRoomDownload({
          requestId: pitchReq.id,
          investorName: pitchReq.name,
          investorEmail: pitchReq.email,
        }).catch((err) => logger.error({ err }, "Failed to log data room download"));
        logger.info({ requestId: pitchReq.id, email: pitchReq.email }, "Ethereal data room download logged");
      });
      stream.on("error", (err) => {
        logger.error({ err }, "Ethereal data room PDF stream error");
        if (!res.headersSent) res.status(500).json({ error: "Stream error" });
      });
      stream.pipe(res);
    } catch (err: any) {
      logger.error({ err }, "Ethereal data room PDF download failed");
      res.status(500).json({ error: "Download failed" });
    }
  });

  // ── Admin: data room download history for a request ───────────────────────
  app.get("/api/ethereal/data-room/downloads/:requestId", requireAuth, async (req: Request, res: Response) => {
    try {
      const { requestId } = req.params;
      const downloads = await storage.getEtherealDataRoomDownloadsByRequestId(requestId);
      res.json(downloads);
    } catch (err: any) {
      logger.error({ err }, "Ethereal data room downloads fetch failed");
      res.status(500).json({ error: "Failed to fetch downloads" });
    }
  });

  // ── Admin: view analytics summary ────────────────────────────────────────
  app.get("/api/ethereal/pitch-deck/views/:requestId", requireAuth, async (req: Request, res: Response) => {
    try {
      const { requestId } = req.params;
      const pitchReq = await storage.getEtherealPitchDeckRequestById(requestId);
      if (!pitchReq) { res.status(404).json({ error: "Request not found" }); return; }
      if (!pitchReq.accessToken) { res.json({ viewCount: 0, lastViewedAt: null, maxSlideReached: 0 }); return; }
      const summary = await storage.getEtherealPitchDeckViewSummary(pitchReq.accessToken);
      res.json(summary);
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck views summary failed");
      res.status(500).json({ error: "Failed to fetch view summary" });
    }
  });

  // ── Admin: slide breakdown ────────────────────────────────────────────────
  app.get("/api/ethereal/pitch-deck/views/:requestId/breakdown", requireAuth, async (req: Request, res: Response) => {
    try {
      const { requestId } = req.params;
      const pitchReq = await storage.getEtherealPitchDeckRequestById(requestId);
      if (!pitchReq) { res.status(404).json({ error: "Request not found" }); return; }
      if (!pitchReq.accessToken) { res.json([]); return; }
      const breakdown = await storage.getEtherealSlideBreakdown(pitchReq.accessToken);
      res.json(breakdown);
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck slide breakdown failed");
      res.status(500).json({ error: "Failed to fetch slide breakdown" });
    }
  });

  // ── Admin: aggregate slide engagement heatmap (all investors) ────────────
  app.get("/api/ethereal/pitch-deck/aggregate-breakdown", requireAuth, async (_req: Request, res: Response) => {
    try {
      const breakdown = await storage.getEtherealSlideAggregateBreakdown();
      res.json(breakdown);
    } catch (err: any) {
      logger.error({ err }, "Ethereal pitch deck aggregate breakdown failed");
      res.status(500).json({ error: "Failed to fetch aggregate breakdown" });
    }
  });
}
