import express, { type Express } from "express";
import { createServer, type Server } from "http";
import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { storage } from "../storage";
import { encryptToken } from "../crypto";
import { insertInvestorEnquirySchema, insertShareEventSchema, insertEmailCampaignSchema, insertContactSchema, insertEmailSendSchema } from "@workspace/db";
import geoip from "geoip-lite";
import { getFacebookAdsAnalytics, getGoogleAnalyticsData } from "../analytics-integrations";
import { logger } from "../lib/logger";
import { generateInvestorPDF } from "../pdf-generator";
import { sendInvestorAccessEmail, sendApplicationNotificationEmail, sendApplicationConfirmationEmail, sendEnquiryNotificationEmail, sendPitchDeckRequestNotificationEmail } from "../email-service";
import { handleLogSlideView, handleGetSlideBreakdown, handleVerifyToken, createPitchDeckSSEHandlers } from "./pitch-deck-handlers";
import { registerEtherealRoutes } from "./ethereal-routes";
import { registerCrmRoutes, upsertLeadCentral } from "./crm-routes";
import { registerClientRoutes } from "./client-routes";
import { registerChatRoutes } from "./chat-routes";
import { ObjectStorageService, ObjectNotFoundError } from "../lib/objectStorage";

const objectStorageService = new ObjectStorageService();

const ADMIN_EMAIL = "dp@spartancapital.com.au";

// Typed shapes for external API responses used in admin routes
interface LinkedInOidcProfile { sub?: string; name?: string }
interface FbGraphError { error?: { message?: string; code?: number } }
interface FbPageData { name?: string }
interface FbPagesData { data?: Array<{ id: string; name: string; access_token: string }> }
interface FbAppData { name?: string; category?: string; link?: string }
interface FbAppError { error?: { message?: string; code?: string } }

// Authentication middleware
function requireAuth(req: any, res: any, next: any) {
  if (req.session?.isAdmin) {
    return next();
  }
  res.status(401).json({ error: "Unauthorized" });
}

// API Key middleware for external integrations
function requireApiKey(req: any, res: any, next: any) {
  const apiKey = req.headers['x-api-key'] || req.query.api_key;
  const validApiKey = process.env.API_KEY || 'spartan-capital-2024'; // Set API_KEY in secrets
  
  if (apiKey === validApiKey) {
    return next();
  }
  res.status(401).json({ error: "Invalid API key" });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Build the final video from scenes if it doesn't exist
  function buildVideoIfNeeded() {
    const dir = path.join(process.cwd(), "attached_assets/generated_videos");
    const finalPath = path.join(dir, "vtnam-padel-ad-final.mp4");
    if (fs.existsSync(finalPath) && fs.statSync(finalPath).size > 10_000) {
      console.log("[video] Final video already exists, skipping build.");
      return;
    }
    console.log("[video] Final video missing — building now...");
    const scenes = ["scene1-beach-padel-danang.mp4","scene2-padel-match-action.mp4","scene3-vietnam-resort-lifestyle.mp4","scene4-padel-closeup.mp4"];
    const concatList = path.join(dir, "concat_list.txt");
    for (const s of scenes) {
      if (!fs.existsSync(path.join(dir, s))) { console.error("[video] Missing scene:", s); return; }
    }
    fs.writeFileSync(concatList, scenes.map(s => `file '${path.join(dir, s)}'`).join("\n"));
    try {
      execSync(`ffmpeg -f concat -safe 0 -i "${concatList}" -an -c:v libx264 -crf 26 -preset fast -pix_fmt yuv420p -movflags +faststart "${finalPath}" -y`, { timeout: 180000 });
      console.log(`[video] Build complete: ${fs.statSync(finalPath).size} bytes`);
    } catch (err: any) {
      console.error("[video] Build failed:", err.message);
    }
  }

  // Trigger build on startup
  setTimeout(buildVideoIfNeeded, 2000);

  // Manual build trigger endpoint
  app.get("/api/video/build", (req, res) => {
    res.json({ status: "building", message: "Video build started — check /api/video/status" });
    setTimeout(buildVideoIfNeeded, 100);
  });

  app.get("/api/video/status", (req, res) => {
    const finalPath = path.join(process.cwd(), "attached_assets/generated_videos/vtnam-padel-ad-final.mp4");
    const exists = fs.existsSync(finalPath);
    const size = exists ? fs.statSync(finalPath).size : 0;
    res.json({ exists, size, ready: size > 10_000_000 });
  });

  // Video routes - serve generated ad video
  function serveVideo(videoPath: string, res: any, req: any, download = false) {
    if (!fs.existsSync(videoPath)) {
      return void res.status(404).json({ error: "Video file not found" });
    }
    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Accept-Ranges", "bytes");
    if (download) {
      res.setHeader("Content-Disposition", 'attachment; filename="vtnam-padel-investment.mp4"');
    }
    const range = req.headers.range;
    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? Math.min(parseInt(parts[1], 10), fileSize - 1) : fileSize - 1;
      const chunksize = end - start + 1;
      res.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
      res.setHeader("Content-Length", chunksize);
      res.status(206);
      fs.createReadStream(videoPath, { start, end }).pipe(res);
    } else {
      res.setHeader("Content-Length", fileSize);
      res.status(200);
      fs.createReadStream(videoPath).pipe(res);
    }
  }

  app.get("/api/video/stream", (req, res) => {
    const videoPath = path.join(process.cwd(), "attached_assets/generated_videos/vtnam-padel-ad-final.mp4");
    console.log("[video] stream — exists:", fs.existsSync(videoPath), "size:", fs.existsSync(videoPath) ? fs.statSync(videoPath).size : 0);
    serveVideo(videoPath, res, req);
  });

  app.get("/api/video/download", (req, res) => {
    const videoPath = path.join(process.cwd(), "attached_assets/generated_videos/vtnam-padel-ad-final.mp4");
    serveVideo(videoPath, res, req, true);
  });

  app.get("/api/download/google-ads-video", (req, res) => {
    const file = path.join(process.cwd(), "attached_assets/generated_videos/vtnam-padel-google-ads.mp4");
    if (!fs.existsSync(file)) return void res.status(404).json({ error: "Not found" });
    const stat = fs.statSync(file);
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Content-Disposition", 'attachment; filename="VTNAM-Padel-Google-Ads.mp4"');
    res.setHeader("Content-Length", stat.size);
    res.setHeader("Cache-Control", "no-store");
    fs.createReadStream(file).pipe(res);
  });

  // Simple download page — works in any browser
  app.get("/get-video", (_req, res) => {
    const file = path.join(process.cwd(), "attached_assets/generated_videos/vtnam-padel-google-ads.mp4");
    const size = fs.existsSync(file) ? (fs.statSync(file).size / 1024 / 1024).toFixed(1) + " MB" : "unavailable";
    res.setHeader("Content-Type", "text/html");
    res.send(`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Download Google Ads Video</title>
<style>
  body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#111;color:#fff}
  .box{text-align:center;padding:40px;border:1px solid #333;border-radius:8px;max-width:400px}
  h2{margin:0 0 8px}
  p{color:#aaa;margin:0 0 24px;font-size:14px}
  a{display:inline-block;background:#fff;color:#111;font-weight:700;padding:14px 32px;border-radius:4px;text-decoration:none;font-size:16px}
  a:hover{background:#eee}
</style></head>
<body>
<div class="box">
  <h2>VTNAM Padel — Google Ads Video</h2>
  <p>File size: ${size}</p>
  <a href="/api/download/google-ads-video" download="VTNAM-Padel-Google-Ads.mp4">DOWNLOAD MP4</a>
</div>
</body></html>`);
  });

  app.get("/api/download/deck", async (_req, res) => {
    try {
      await generateInvestorPDF(res);
    } catch (err) {
      res.status(500).json({ error: "Failed to generate PDF" });
    }
  });

  // Personalised deck with investor's access link embedded (admin only)
  app.get("/api/pitch-deck/deck/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const request = await storage.getPitchDeckRequestById(id);
      if (!request || request.status !== "approved" || !request.accessToken) {
        return void res.status(404).json({ error: "Approved request not found" });
      }
      const accessUrl = `https://vtnamsports.spartancapital.com.au/pitch-deck?token=${request.accessToken}`;
      await generateInvestorPDF(res, { accessUrl, investorName: request.name });
    } catch (err) {
      res.status(500).json({ error: "Failed to generate PDF" });
    }
  });

  app.get("/api/download/application", (_req, res) => {
    // __dirname = dist/ (set by esbuild banner); public/ is one level up from dist/
    const file = path.join(__dirname, "../public/VTNAM-Sports-Share-Application-Form.pdf");
    if (!fs.existsSync(file)) return void res.status(404).json({ error: "Not found" });
    res.download(file, "VTNAM-Sports-Share-Application-Form.pdf");
  });

  app.get("/api/video/bg/:scene", (req, res) => {
    const { scene } = req.params;
    const allowed = ["scene0","scene1","scene2","scene4","scene5"];
    if (!allowed.includes(scene)) return void res.status(404).json({ error: "Not found" });
    const videoPath = path.join(process.cwd(), `attached_assets/generated_videos/bg_vid_${scene}.mp4`);
    if (!fs.existsSync(videoPath)) return void res.status(404).json({ error: "Video not found" });
    serveVideo(videoPath, res, req);
  });

  app.get("/api/video/music", (req, res) => {
    const audioPath = path.join(process.cwd(), "attached_assets/generated_videos/energy_music.mp3");
    if (!fs.existsSync(audioPath)) return void res.status(404).json({ error: "Music not found" });
    const stat = fs.statSync(audioPath);
    res.writeHead(200, { "Content-Length": stat.size, "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=3600" });
    fs.createReadStream(audioPath).pipe(res);
  });

  app.get("/api/video/vo/:scene", (req, res) => {
    const { scene } = req.params;
    const allowed = ["scene0","scene1","scene2","scene3","scene4","scene5"];
    if (!allowed.includes(scene)) return void res.status(404).json({ error: "Not found" });
    const audioPath = path.join(process.cwd(), `attached_assets/generated_videos/vo_${scene}.mp3`);
    if (!fs.existsSync(audioPath)) return void res.status(404).json({ error: "Audio not found" });
    const stat = fs.statSync(audioPath);
    res.writeHead(200, { "Content-Length": stat.size, "Content-Type": "audio/mpeg", "Cache-Control": "no-store" });
    fs.createReadStream(audioPath).pipe(res);
  });

  app.get("/api/video/music", (req, res) => {
    const musicPath = path.join(process.cwd(), "attached_assets/generated_videos/cinematic_music.aac");
    if (!fs.existsSync(musicPath)) {
      return void res.status(404).json({ error: "Music not found" });
    }
    const stat = fs.statSync(musicPath);
    res.writeHead(200, { "Content-Length": stat.size, "Content-Type": "audio/aac" });
    fs.createReadStream(musicPath).pipe(res);
  });

  // External API endpoint - Contact database access with API key
  app.get("/api/v1/contacts", requireApiKey, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 100;
      const offset = (page - 1) * limit;
      
      // Optional filters
      const country = req.query.country as string;
      const leadStatus = req.query.leadStatus as string;
      const marketingOptIn = req.query.marketingOptIn as string;
      
      const filters: any = {};
      if (country) filters.country = country;
      if (leadStatus && leadStatus !== 'all') filters.leadStatus = leadStatus;
      if (marketingOptIn && marketingOptIn !== 'all') filters.marketingOptIn = marketingOptIn;
      
      const result = await storage.getContactsPaginated(offset, limit, filters);
      
      res.json({
        success: true,
        data: result.contacts,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages: Math.ceil(result.total / limit)
        }
      });
    } catch (error: any) {
      console.error('[API] Error fetching contacts:', error);
      res.status(500).json({ error: error.message });
    }
  });
  

  // Serve static files from server/public (email images, etc.)
  // Using a specific route handler to prevent Vite middleware from intercepting
  const path = await import('path');
  const fs = await import('fs');
  
  app.get('/images/*wildcard', (req, res) => {
    // Remove leading slash from req.path to prevent path.join from treating it as absolute
    const relativePath = req.path.startsWith('/') ? req.path.substring(1) : req.path;
    const imagePath = path.join(import.meta.dirname, 'public', relativePath);
    
    // Security: Prevent directory traversal
    const publicDir = path.join(import.meta.dirname, 'public');
    
    console.log('[IMAGE] Request:', {
      reqPath: req.path,
      relativePath,
      imagePath,
      publicDir,
      exists: fs.existsSync(imagePath),
      startsWithPublic: imagePath.startsWith(publicDir)
    });
    
    if (!imagePath.startsWith(publicDir)) {
      return void res.status(403).send('Forbidden');
    }
    
    if (fs.existsSync(imagePath)) {
      res.sendFile(imagePath);
    } else {
      res.status(404).send('Image not found');
    }
  });
  
  // DEBUG ENDPOINT - Verify deployed code version and OAuth config
  app.get("/api/debug/deployment", (req, res) => {
    const host = req.get('host');
    const protocol = req.protocol;
    
    // Get Facebook App ID from environment
    const fbAppId = (process.env.FACEBOOK_APP_ID || '').trim();
    const fbAppSecret = (process.env.FACEBOOK_APP_SECRET || '').trim();
    const linkedinClientId = (process.env.LINKEDIN_CLIENT_ID || '').trim();
    const linkedinClientSecret = (process.env.LINKEDIN_CLIENT_SECRET || '').trim();
    
    res.json({
      deployedAt: new Date().toISOString(),
      codeVersion: "v3-oauth-diagnostics",
      host: host,
      reqProtocol: req.protocol,
      forcedProtocol: protocol,
      sessionSecure: process.env.NODE_ENV === 'production',
      nodeEnv: process.env.NODE_ENV,
      googleRedirectUri: `${protocol}://${host}/api/oauth/google/callback`,
      facebookRedirectUri: `${protocol}://${host}/api/oauth/facebook/callback`,
      linkedinRedirectUri: `${protocol}://${host}/api/oauth/linkedin/callback`,
      credentials: {
        facebookAppId: fbAppId ? `${fbAppId.substring(0, 4)}...${fbAppId.substring(fbAppId.length - 4)}` : 'NOT_SET',
        facebookAppIdLength: fbAppId.length,
        facebookAppSecretConfigured: fbAppSecret.length > 0,
        linkedinClientIdConfigured: linkedinClientId.length > 0,
        linkedinClientIdLength: linkedinClientId.length,
        linkedinClientSecretConfigured: linkedinClientSecret.length > 0,
      }
    });
  });

  // Admin login
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { password } = req.body;
      console.log("[LOGIN] Login attempt received");
      
      // Get client IP address
      const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() || 
                       req.socket.remoteAddress || 
                       'unknown';
      
      // Get user agent
      const userAgent = req.headers['user-agent'] || 'unknown';
      
      // Get geolocation from IP
      let country = null;
      let city = null;
      
      if (clientIp && clientIp !== 'unknown' && !clientIp.includes('::1') && !clientIp.includes('127.0.0.1')) {
        const geo = geoip.lookup(clientIp);
        if (geo) {
          country = geo.country || null;
          city = geo.city || null;
        }
      }
      
      // Check for recent failed login attempts from this IP (rate limiting)
      const recentFailedAttempts = await storage.getRecentFailedLoginAttempts(clientIp, 15);
      if (recentFailedAttempts.length >= 5) {
        console.log(`[LOGIN] Rate limit exceeded for IP ${clientIp}: ${recentFailedAttempts.length} failed attempts in last 15 minutes`);
        
        // Log this as a failed attempt
        await storage.createAdminLoginLog({
          success: false,
          ipAddress: clientIp,
          userAgent: userAgent,
          country: country,
          city: city,
          failureReason: "Too many failed attempts",
        });
        
        return void res.status(429).json({ 
          error: "Too many failed login attempts. Please try again in 15 minutes." 
        });
      }
      
      if (password === process.env.ADMIN_PASSWORD) {
        console.log("[LOGIN] Password correct, setting session");
        req.session.isAdmin = true;
        
        // Log successful login
        await storage.createAdminLoginLog({
          success: true,
          ipAddress: clientIp,
          userAgent: userAgent,
          country: country,
          city: city,
          failureReason: null,
        });
        
        // Explicitly save session to ensure it persists
        req.session.save((err) => {
          if (err) {
            console.error("[LOGIN] Error saving session:", err);
            return void res.status(500).json({ error: "Session save failed" });
          }
          console.log("[LOGIN] Session saved successfully, sessionID:", req.sessionID);
          res.json({ success: true });
        });
      } else {
        console.log("[LOGIN] Invalid password");
        
        // Log failed login attempt
        await storage.createAdminLoginLog({
          success: false,
          ipAddress: clientIp,
          userAgent: userAgent,
          country: country,
          city: city,
          failureReason: "Invalid password",
        });
        
        res.status(401).json({ error: "Invalid password" });
      }
    } catch (error) {
      console.error("[LOGIN] Error during login:", error);
      
      // Log error as failed login
      try {
        const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() || 
                         req.socket.remoteAddress || 
                         'unknown';
        const userAgent = req.headers['user-agent'] || 'unknown';
        
        await storage.createAdminLoginLog({
          success: false,
          ipAddress: clientIp,
          userAgent: userAgent,
          country: null,
          city: null,
          failureReason: "Server error",
        });
      } catch (logError) {
        console.error("[LOGIN] Error logging failed attempt:", logError);
      }
      
      res.status(500).json({ error: "Login failed" });
    }
  });

  // Admin logout
  app.post("/api/admin/logout", async (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Error during logout:", err);
        return void res.status(500).json({ error: "Logout failed" });
      }
      res.json({ success: true });
    });
  });

  // Check admin session
  app.get("/api/admin/session", async (req, res) => {
    const isAdmin = !!req.session?.isAdmin;
    res.json({ isAdmin });
  });


  // Get admin login logs (protected)
  app.get("/api/admin/login-logs", requireAuth, async (req, res) => {
    try {
      const logs = await storage.getAllAdminLoginLogs();
      res.json(logs);
    } catch (error) {
      console.error("Error fetching login logs:", error);
      res.status(500).json({ error: "Failed to fetch login logs" });
    }
  });

  // ========== Share Applications ==========

  // Public: request a presigned GCS upload URL for application documents
  app.post("/api/storage/uploads/request-url", async (req, res) => {
    try {
      const { name, size, contentType } = req.body as any;
      if (!name || !contentType) {
        return void res.status(400).json({ error: "name and contentType are required" });
      }
      if (size && size > 20 * 1024 * 1024) {
        return void res.status(400).json({ error: "Maximum file size is 20 MB" });
      }
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
      res.json({ uploadURL, objectPath });
    } catch (err: any) {
      req.log.error({ err }, "Storage presigned URL error");
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  // Admin: serve a stored document — GET /api/storage/object?path=/objects/...
  app.get("/api/storage/object", requireAuth, async (req, res) => {
    try {
      const rawPath = String(req.query.path || "");
      if (!rawPath) return void res.status(400).json({ error: "path query param required" });
      const objectPath = rawPath.startsWith("/objects/") ? rawPath : `/objects/${rawPath.replace(/^\//, "")}`;
      const file = await objectStorageService.getObjectEntityFile(objectPath);
      const response = await objectStorageService.downloadObject(file);
      const ct = response.headers.get("Content-Type");
      if (ct) res.setHeader("Content-Type", ct);
      res.setHeader("Cache-Control", "private, max-age=3600");
      const buf = await response.arrayBuffer();
      res.send(Buffer.from(buf));
    } catch (err: any) {
      if (err instanceof ObjectNotFoundError) return void res.status(404).json({ error: "Not found" });
      req.log.error({ err }, "Storage serve error");
      res.status(500).json({ error: "Failed to serve document" });
    }
  });

  // Public: submit application form
  app.post("/api/share-application", async (req, res) => {
    try {
      const body = req.body as any;
      const amount = parseInt(body.investmentAmountUsd, 10);
      if (!amount || amount < 25000) {
        return void res.status(400).json({ error: "Minimum investment is USD $25,000" });
      }
      const data = {
        investmentAmountUsd: amount,
        numberOfUnits: amount, // $1 per unit
        applicant1Name: String(body.applicant1Name || "").trim(),
        applicant2Name: body.applicant2Name ? String(body.applicant2Name).trim() : undefined,
        addressStreet: String(body.addressStreet || "").trim(),
        addressSuburb: String(body.addressSuburb || "").trim(),
        addressCountry: String(body.addressCountry || "").trim(),
        addressState: body.addressState ? String(body.addressState).trim() : undefined,
        addressPostcode: String(body.addressPostcode || "").trim(),
        tfnAbnApplicant1: body.tfnAbnApplicant1 ? String(body.tfnAbnApplicant1).trim() : undefined,
        tfnAbnApplicant2: body.tfnAbnApplicant2 ? String(body.tfnAbnApplicant2).trim() : undefined,
        phone: String(body.phone || "").trim(),
        email: String(body.email || "").trim(),
        declarationAccepted: body.declarationAccepted === true || body.declarationAccepted === "true",
        passportPath: body.passportPath ? String(body.passportPath).trim() : undefined,
        driversLicensePath: body.driversLicensePath ? String(body.driversLicensePath).trim() : undefined,
        bankTransferPath: body.bankTransferPath ? String(body.bankTransferPath).trim() : undefined,
      };
      const required = ["applicant1Name", "addressStreet", "addressSuburb", "addressCountry", "addressPostcode", "phone", "email"] as const;
      for (const f of required) {
        if (!data[f]) return void res.status(400).json({ error: `${f} is required` });
      }
      if (!data.declarationAccepted) {
        return void res.status(400).json({ error: "You must accept the declaration" });
      }
      const saved = await storage.createShareApplication(data);
      // Fire-and-forget emails — don't block the response
      sendApplicationNotificationEmail({
        applicant1Name: data.applicant1Name,
        email: data.email,
        phone: data.phone,
        investmentAmountUsd: data.investmentAmountUsd,
        numberOfUnits: data.numberOfUnits,
        addressCountry: data.addressCountry,
      }).catch(() => {});
      sendApplicationConfirmationEmail({
        applicant1Name: data.applicant1Name,
        email: data.email,
        investmentAmountUsd: data.investmentAmountUsd,
        numberOfUnits: data.numberOfUnits,
      }).catch(() => {});
      res.json({ success: true, id: saved.id });
    } catch (err: any) {
      req.log.error({ err }, "Share application submit error");
      res.status(500).json({ error: "Failed to save application" });
    }
  });

  // Admin: list all applications
  app.get("/api/share-applications", requireAuth, async (_req, res) => {
    try {
      const apps = await storage.getAllShareApplications();
      res.json(apps);
    } catch (err: any) {
      res.status(500).json({ error: "Failed to fetch applications" });
    }
  });

  // Admin: update application status/notes
  app.patch("/api/share-applications/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const body = req.body as any;
      const updated = await storage.updateShareApplication(id, {
        status: body.status,
        notes: body.notes,
        reviewedAt: body.status !== "pending" ? new Date() : undefined,
      });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: "Failed to update application" });
    }
  });

  // Admin: delete an application
  app.delete("/api/share-applications/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteShareApplication(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      req.log.error({ err }, "Failed to delete application");
      res.status(500).json({ error: "Failed to delete application" });
    }
  });

  // Test email delivery (admin only)
  app.post("/api/admin/test-email", requireAuth, async (req, res) => {
    try {
      const to = (req.body as any).to as string;
      if (!to) return void res.status(400).json({ error: "to is required" });

      // Use a real approved token so the link in the test email actually works
      const live = await storage.getPitchDeckRequestByEmail(to).then(async r => {
        if (r?.status === "approved" && r.accessToken && r.tokenExpiresAt && new Date(r.tokenExpiresAt) > new Date()) return r;
        // Fall back to any live approved request
        const { db } = await import("@workspace/db");
        const { pitchDeckRequests } = await import("@workspace/db/schema");
        const { eq, and, gt } = await import("drizzle-orm");
        const rows = await db.select().from(pitchDeckRequests)
          .where(and(eq(pitchDeckRequests.status, "approved"), gt(pitchDeckRequests.tokenExpiresAt, new Date())))
          .limit(1);
        return rows[0] ?? null;
      });
      const accessUrl = live?.accessToken
        ? `https://vtnamsports.spartancapital.com.au/pitch-deck?token=${live.accessToken}`
        : `https://vtnamsports.spartancapital.com.au`;

      const sent = await sendInvestorAccessEmail({
        to,
        name: "Test Investor",
        accessUrl,
        expiryDate: live?.tokenExpiresAt
          ? new Date(live.tokenExpiresAt).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })
          : "1 January 2027",
      });
      res.json({ success: sent, message: sent ? "Email sent" : "All providers failed — check server logs" });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get server outbound IP (admin only — used to whitelist in Brevo)
  app.get("/api/admin/server-ip", requireAuth, async (_req, res) => {
    try {
      const r = await fetch("https://api.ipify.org?format=json");
      const d = await r.json() as { ip: string };
      res.json({ ip: d.ip });
    } catch {
      res.status(500).json({ error: "Could not fetch outbound IP" });
    }
  });

  // Get tracking config (public)
  app.get("/api/tracking-config", async (req, res) => {
    res.json({ 
      facebookPixelId: process.env.FACEBOOK_PIXEL_ID || '',
      facebookPixelId2: process.env.FACEBOOK_PIXEL_ID_2 || ''
    });
  });

  // Get all investor enquiries (protected)
  app.get("/api/investor-enquiries", requireAuth, async (req, res) => {
    try {
      const enquiries = await storage.getAllInvestorEnquiries();
      res.json(enquiries);
    } catch (error) {
      console.error("Error fetching investor enquiries:", error);
      res.status(500).json({ error: "Failed to fetch enquiries" });
    }
  });

  // Get enquiries count (public for social proof)
  app.get("/api/investor-enquiries/count", async (req, res) => {
    try {
      const enquiries = await storage.getAllInvestorEnquiries();
      res.json({ count: enquiries.length });
    } catch (error) {
      console.error("Error fetching enquiries count:", error);
      res.status(500).json({ error: "Failed to fetch count" });
    }
  });

  // Delete investor enquiry (protected)
  app.delete("/api/investor-enquiries/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteInvestorEnquiry(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting investor enquiry:", error);
      res.status(500).json({ error: "Failed to delete enquiry" });
    }
  });

  // ── Brevo contact sync helper ────────────────────────────────────────────────
  async function syncContactToBrevo(data: {
    email: string;
    name?: string | null;
    phone?: string | null;
    investmentAmount?: string | null;
    country?: string | null;
    city?: string | null;
  }): Promise<void> {
    const apiKey = process.env.BREVO_API_KEY;
    if (!apiKey) return;
    const parts = (data.name || "").trim().split(" ");
    const firstName = parts[0] || "";
    const lastName = parts.slice(1).join(" ") || "";
    await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: data.email,
        attributes: {
          FIRSTNAME: firstName,
          LASTNAME: lastName,
          ...(data.phone ? { SMS: data.phone } : {}),
          ...(data.investmentAmount ? { INVESTMENT_AMOUNT: data.investmentAmount } : {}),
          ...(data.country ? { COUNTRY: data.country } : {}),
          ...(data.city ? { CITY: data.city } : {}),
          SOURCE: "Investor Landing Page",
        },
        updateEnabled: true,
      }),
    });
  }

  // Investor enquiry submission endpoint
  app.post("/api/investor-enquiry", async (req, res) => {
    try {
      // Validate the request body
      const validationResult = insertInvestorEnquirySchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return void res.status(400).json({ 
          error: "Invalid enquiry data", 
          details: validationResult.error.issues 
        });
      }

      const enquiryData = validationResult.data;

      // Get client IP address
      const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() || 
                       req.socket.remoteAddress || 
                       'unknown';

      // Get geolocation from IP
      let country = null;
      let city = null;
      
      if (clientIp && clientIp !== 'unknown' && !clientIp.includes('::1') && !clientIp.includes('127.0.0.1')) {
        const geo = geoip.lookup(clientIp);
        if (geo) {
          country = geo.country || null;
          city = geo.city || null;
        }
      }

      // Combine data with geolocation and browser info
      const fullEnquiryData = {
        ...enquiryData,
        country,
        city,
      };

      // Save to storage
      const savedEnquiry = await storage.createInvestorEnquiry(fullEnquiryData);

      // Fire-and-forget email notification — don't block the response
      sendEnquiryNotificationEmail({
        name: enquiryData.name,
        email: enquiryData.email,
        phone: enquiryData.phone,
        investmentAmount: enquiryData.investmentAmount,
        message: enquiryData.message ?? null,
        country,
        city,
        opportunity: "vtnam",
      }).catch(() => {});

      // Fire-and-forget: central contacts + Brevo (via CRM pipeline, includes deal tagging)
      upsertLeadCentral({
        email: enquiryData.email,
        name: enquiryData.name,
        phone: enquiryData.phone ?? null,
        investmentAmount: enquiryData.investmentAmount ?? null,
        country,
        city,
        dealSlug: "vtnam-sports",
        source: "form-enquiry",
      }).catch(() => {});

      res.json({ 
        success: true, 
        message: "Thank you for your interest. We will be in touch soon.",
        enquiry: savedEnquiry 
      });
    } catch (error) {
      console.error("Error processing investor enquiry:", error);
      res.status(500).json({ 
        error: "Failed to process enquiry. Please try again." 
      });
    }
  });

  // Share event tracking endpoint
  app.post("/api/share-event", async (req, res) => {
    try {
      const { product: requestedProduct, ...eventInput } = req.body ?? {};
      const validationResult = insertShareEventSchema.safeParse(eventInput);
      
      if (!validationResult.success) {
        return void res.status(400).json({ 
          error: "Invalid share event data", 
          details: validationResult.error.issues 
        });
      }

      const eventData = validationResult.data;
      const origin = `${req.get("origin") || ""} ${req.get("referer") || ""}`.toLowerCase();
      const inferredProduct = origin.includes("ethereal")
        ? "ethereal"
        : origin.includes("vtnam")
          ? "vtnam"
          : origin.includes("investments.") || origin.includes("spartancapital.com.au")
            ? "spartan"
            : "vtnam";
      const product = ["spartan", "vtnam", "ethereal"].includes(requestedProduct)
        ? requestedProduct
        : inferredProduct;

      // Get client IP address
      const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() || 
                       req.socket.remoteAddress || 
                       'unknown';

      // Get geolocation from IP
      let country = null;
      let city = null;
      
      if (clientIp && clientIp !== 'unknown' && !clientIp.includes('::1') && !clientIp.includes('127.0.0.1')) {
        const geo = geoip.lookup(clientIp);
        if (geo) {
          country = geo.country || null;
          city = geo.city || null;
        }
      }

      // Combine data with geolocation
      const fullEventData = {
        ...eventData,
        platform: `${product}:${eventData.platform}`,
        country,
        city,
      };

      // Save to storage
      const savedEvent = await storage.createShareEvent(fullEventData);

      res.json({ 
        success: true, 
        message: "Share event tracked",
        event: savedEvent 
      });
    } catch (error) {
      console.error("Error tracking share event:", error);
      res.status(500).json({ 
        error: "Failed to track share event" 
      });
    }
  });

  // Get all share events (protected)
  app.get("/api/share-events", requireAuth, async (req, res) => {
    try {
      const events = await storage.getAllShareEvents();
      res.json(events.map((event) => {
        const rawPlatform = event.platform || "";
        const separator = rawPlatform.indexOf(":");
        const taggedProduct = separator > 0 ? rawPlatform.slice(0, separator) : "";
        const product = ["spartan", "vtnam", "ethereal"].includes(taggedProduct)
          ? taggedProduct
          : "vtnam";
        return {
          ...event,
          product,
          platform: separator > 0 ? rawPlatform.slice(separator + 1) : rawPlatform,
        };
      }));
    } catch (error) {
      console.error("Error fetching share events:", error);
      res.status(500).json({ error: "Failed to fetch share events" });
    }
  });

  // Delete share event (protected)
  app.delete("/api/share-events/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteShareEvent(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting share event:", error);
      res.status(500).json({ error: "Failed to delete share event" });
    }
  });


  // Get integrated analytics from Facebook Ads (protected)
  app.get("/api/analytics/facebook", requireAuth, async (req, res) => {
    try {
      const accessToken = process.env.FACEBOOK_ACCESS_TOKEN;
      const adAccountId = await storage.getSetting('facebook_ads_account_id');
      
      const analytics = await getFacebookAdsAnalytics(
        accessToken,
        adAccountId
      );
      res.json(analytics);
    } catch (error: any) {
      console.error("Error fetching Facebook analytics:", error);
      res.status(500).json({ error: error.message || "Failed to fetch Facebook analytics" });
    }
  });

  // Get integrated analytics from Google Analytics (protected)
  app.get("/api/analytics/google", requireAuth, async (req, res) => {
    try {
      const propertyId = await storage.getSetting('google_analytics_property_id') || process.env.GA4_PROPERTY_ID;
      const accessToken = req.query.accessToken as string | undefined;
      
      const analytics = await getGoogleAnalyticsData(
        propertyId,
        accessToken
      );
      res.json(analytics);
    } catch (error: any) {
      console.error("Error fetching Google Analytics:", error);
      res.status(500).json({ error: error.message || "Failed to fetch Google Analytics" });
    }
  });

  // Get integrated analytics from LinkedIn Ads (protected)
  app.get("/api/analytics/linkedin", requireAuth, async (req, res) => {
    try {
      const { getLinkedInAdsAnalytics } = await import('../linkedin-ads-service');
      const analytics = await getLinkedInAdsAnalytics(storage);
      res.json(analytics);
    } catch (error: any) {
      console.error("Error fetching LinkedIn Ads analytics:", error);
      res.status(500).json({ error: error.message || "Failed to fetch LinkedIn Ads analytics" });
    }
  });

  // Get all settings (protected)
  app.get("/api/settings", requireAuth, async (req, res) => {
    try {
      const allSettings = await storage.getAllSettings();
      const settingsMap = allSettings.reduce((acc, setting) => {
        acc[setting.key] = setting.value;
        return acc;
      }, {} as Record<string, string>);
      res.json(settingsMap);
    } catch (error) {
      console.error("Error fetching settings:", error);
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  // Update a setting (protected)
  app.put("/api/settings/:key", requireAuth, async (req, res) => {
    try {
      const { key } = req.params;
      const { value } = req.body;
      
      if (!value) {
        return void res.status(400).json({ error: "Value is required" });
      }

      const setting = await storage.setSetting(key, value);
      res.json(setting);
    } catch (error) {
      console.error("Error updating setting:", error);
      res.status(500).json({ error: "Failed to update setting" });
    }
  });


  // ========== Email Campaigns Routes ==========

  // Get all email campaigns (protected)
  app.get("/api/email-campaigns", requireAuth, async (req, res) => {
    try {
      const campaigns = await storage.getAllEmailCampaigns();
      res.json(campaigns);
    } catch (error) {
      console.error("Error fetching email campaigns:", error);
      res.status(500).json({ error: "Failed to fetch campaigns" });
    }
  });

  // Get single email campaign (protected)
  app.get("/api/email-campaigns/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const campaign = await storage.getEmailCampaignById(id);
      if (!campaign) {
        return void res.status(404).json({ error: "Campaign not found" });
      }
      res.json(campaign);
    } catch (error) {
      console.error("Error fetching email campaign:", error);
      res.status(500).json({ error: "Failed to fetch campaign" });
    }
  });

  // Create email campaign (protected)
  app.post("/api/email-campaigns", requireAuth, async (req, res) => {
    try {
      const validatedData = insertEmailCampaignSchema.parse(req.body);
      const campaign = await storage.createEmailCampaign(validatedData);
      res.json(campaign);
    } catch (error: any) {
      console.error("Error creating email campaign:", error);
      res.status(400).json({ error: error.message || "Failed to create campaign" });
    }
  });

  // Update email campaign (protected)
  app.put("/api/email-campaigns/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const campaign = await storage.updateEmailCampaign(id, req.body);
      res.json(campaign);
    } catch (error: any) {
      console.error("Error updating email campaign:", error);
      res.status(400).json({ error: error.message || "Failed to update campaign" });
    }
  });

  // Delete email campaign (protected)
  app.delete("/api/email-campaigns/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteEmailCampaign(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting email campaign:", error);
      res.status(500).json({ error: "Failed to delete campaign" });
    }
  });

  // Send campaign to contacts via Resend Broadcasts (protected)
  app.post("/api/email-campaigns/:id/send", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { scheduledAt } = req.body;
      
      const campaign = await storage.getEmailCampaignById(id);
      if (!campaign) {
        return void res.status(404).json({ error: "Campaign not found" });
      }

      // Use Resend Broadcasts to send to entire audience
      const { ResendBroadcastsService } = await import('../resend-broadcasts-service');
      const broadcastService = new ResendBroadcastsService(storage);

      const scheduleDate = scheduledAt ? new Date(scheduledAt) : undefined;
      await broadcastService.sendBroadcast(id, scheduleDate);

      // Get audience size for response
      const audienceId = await broadcastService.getOrCreateAudience();
      const audiencesResponse = await broadcastService.listBroadcasts();
      
      res.json({ 
        success: true, 
        message: scheduleDate 
          ? `Campaign scheduled for ${scheduleDate.toLocaleString()}` 
          : 'Campaign sent to Resend audience',
        status: scheduleDate ? 'scheduled' : 'sending',
      });
    } catch (error: any) {
      console.error("Error sending campaign via Resend:", error);
      res.status(500).json({ error: error.message || "Failed to send campaign" });
    }
  });

  // Get campaign analytics from Resend (protected)
  app.get("/api/email-campaigns/:id/analytics", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const campaign = await storage.getEmailCampaignById(id);
      
      if (!campaign) {
        return void res.status(404).json({ error: "Campaign not found" });
      }

      // Sync latest stats from Resend if broadcast exists
      if (campaign.resendBroadcastId) {
        const { ResendBroadcastsService } = await import('../resend-broadcasts-service');
        const broadcastService = new ResendBroadcastsService(storage);
        await broadcastService.syncCampaignStats(id);
        
        // Fetch updated campaign
        const updatedCampaign = await storage.getEmailCampaignById(id);
        return void res.json({
          delivered: updatedCampaign?.delivered || 0,
          opened: updatedCampaign?.opened || 0,
          clicked: updatedCampaign?.clicked || 0,
          bounced: updatedCampaign?.bounced || 0,
          complained: updatedCampaign?.complained || 0,
          totalRecipients: updatedCampaign?.totalRecipients || 0,
          lastSyncedAt: updatedCampaign?.lastSyncedAt,
        });
      }

      // Return zeros if no Resend broadcast yet
      res.json({
        delivered: 0,
        opened: 0,
        clicked: 0,
        bounced: 0,
        complained: 0,
        totalRecipients: 0,
      });
    } catch (error: any) {
      console.error("Error fetching campaign analytics:", error);
      res.status(500).json({ error: error.message || "Failed to fetch campaign analytics" });
    }
  });

  // Legacy endpoint for backward compatibility
  app.get("/api/email-campaigns/:id/sends", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const sends = await storage.getEmailSendsByCampaignId(id);
      res.json(sends);
    } catch (error) {
      console.error("Error fetching campaign sends:", error);
      res.status(500).json({ error: "Failed to fetch campaign sends" });
    }
  });

  // ========== Contacts Routes ==========

  // Get contacts with pagination (protected)
  app.get("/api/contacts", requireAuth, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 100;
      const offset = (page - 1) * pageSize;
      const query = req.query.q as string;
      const sortField = (req.query.sortField as string) || 'createdAt';
      const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'desc';
      
      // Build filters object from query params
      const filters: any = {};
      if (req.query.country) filters.country = req.query.country as string;
      if (req.query.leadStatus) filters.leadStatus = req.query.leadStatus as string;
      if (req.query.marketingOptIn) filters.marketingOptIn = req.query.marketingOptIn as string;
      if (req.query.unsubscribed) filters.unsubscribed = req.query.unsubscribed as string;
      if (req.query.bounceStatus) filters.bounceStatus = req.query.bounceStatus as string;
      if (req.query.deliveryStatus) filters.deliveryStatus = req.query.deliveryStatus as string;
      if (req.query.domain) filters.domain = req.query.domain as string;
      if (req.query.quickFilter) filters.quickFilter = req.query.quickFilter as string;
      
      let result;
      if (query && query.trim()) {
        // Search across all contacts
        result = await storage.searchContacts(query.trim(), offset, pageSize, filters, sortField, sortOrder);
      } else {
        // Regular pagination
        result = await storage.getContactsPaginated(offset, pageSize, filters, sortField, sortOrder);
      }
      
      res.json(result);
    } catch (error) {
      console.error("Error fetching contacts:", error);
      res.status(500).json({ error: "Failed to fetch contacts" });
    }
  });

  // Get total contact count (protected)
  app.get("/api/contacts/count", requireAuth, async (req, res) => {
    try {
      const count = await storage.getContactCount();
      res.json({ count });
    } catch (error) {
      console.error("Error fetching contact count:", error);
      res.status(500).json({ error: "Failed to fetch contact count" });
    }
  });

  // Get unique countries from contacts (protected)
  app.get("/api/contacts/countries", requireAuth, async (req, res) => {
    try {
      const countries = await storage.getUniqueCountries();
      res.json({ countries });
    } catch (error) {
      console.error("Error fetching countries:", error);
      res.status(500).json({ error: "Failed to fetch countries" });
    }
  });

  // Get all contact IDs (protected) - for bulk operations
  app.get("/api/contacts/ids", requireAuth, async (req, res) => {
    try {
      const ids = await storage.getAllContactIds();
      res.json({ ids });
    } catch (error) {
      console.error("Error fetching contact IDs:", error);
      res.status(500).json({ error: "Failed to fetch contact IDs" });
    }
  });

  // Create contact (protected)
  app.post("/api/contacts", requireAuth, async (req, res) => {
    try {
      const validatedData = insertContactSchema.parse(req.body);
      
      // Auto-detect country from phone numbers or IP address
      if (!validatedData.country || !validatedData.countryCode) {
        const { autoDetectCountry } = await import('../phone-country-utils');
        const ipAddress = req.ip || req.headers['x-forwarded-for'] as string || req.socket.remoteAddress;
        
        const countryInfo = autoDetectCountry({
          existingCountry: validatedData.country,
          existingCountryCode: validatedData.countryCode,
          phone: validatedData.phone,
          mobile: validatedData.mobile,
          ipAddress: ipAddress,
        });
        
        if (countryInfo) {
          validatedData.country = countryInfo.country;
          validatedData.countryCode = countryInfo.countryCode;
        }
      }
      
      const contact = await storage.createContact(validatedData);
      
      // Auto-sync to Resend
      try {
        const { ResendSyncService } = await import('../resend-sync-service');
        const resendSync = new ResendSyncService(storage as any);
        await resendSync.syncContactToResend(contact);
      } catch (syncError) {
        console.error('Failed to sync contact to Resend:', syncError);
        // Don't fail the request if sync fails
      }
      
      res.json(contact);
    } catch (error: any) {
      console.error("Error creating contact:", error);
      res.status(400).json({ error: error.message || "Failed to create contact" });
    }
  });

  // Update contact (protected)
  app.put("/api/contacts/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      
      // Auto-detect country if phone/mobile was updated and country is missing
      if (!updateData.country || !updateData.countryCode) {
        const existingContact = await storage.getContactById(id);
        if (existingContact) {
          const { autoDetectCountry } = await import('../phone-country-utils');
          const ipAddress = req.ip || req.headers['x-forwarded-for'] as string || req.socket.remoteAddress;
          
          const countryInfo = autoDetectCountry({
            existingCountry: updateData.country || existingContact.country,
            existingCountryCode: updateData.countryCode || existingContact.countryCode,
            phone: updateData.phone || existingContact.phone,
            mobile: updateData.mobile || existingContact.mobile,
            ipAddress: ipAddress,
          });
          
          if (countryInfo && !updateData.country) {
            updateData.country = countryInfo.country;
            updateData.countryCode = countryInfo.countryCode;
          }
        }
      }
      
      const contact = await storage.updateContact(id, updateData);
      
      // Auto-sync to Resend
      try {
        const { ResendSyncService } = await import('../resend-sync-service');
        const resendSync = new ResendSyncService(storage as any);
        await resendSync.syncContactToResend(contact);
      } catch (syncError) {
        console.error('Failed to sync contact to Resend:', syncError);
      }
      
      res.json(contact);
    } catch (error: any) {
      console.error("Error updating contact:", error);
      res.status(400).json({ error: error.message || "Failed to update contact" });
    }
  });

  // Delete contact (protected)
  app.delete("/api/contacts/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const contact = await storage.getContactById(id);
      
      // Remove from Resend first
      if (contact) {
        try {
          const { ResendSyncService } = await import('../resend-sync-service');
          const resendSync = new ResendSyncService(storage as any);
          await resendSync.removeContactFromResend(contact);
        } catch (syncError) {
          console.error('Failed to remove contact from Resend:', syncError);
        }
      }
      
      await storage.deleteContact(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting contact:", error);
      res.status(500).json({ error: "Failed to delete contact" });
    }
  });

  // Find contacts with invalid email formats (protected)
  app.get("/api/contacts/invalid-emails", requireAuth, async (req, res) => {
    try {
      const invalidEmails = await storage.findInvalidEmailContacts();
      
      const summary = {
        totalInvalidEmails: invalidEmails.length,
        issueBreakdown: invalidEmails.reduce((acc, item) => {
          acc[item.issue] = (acc[item.issue] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      };
      
      res.json({ invalidEmails, summary });
    } catch (error: any) {
      console.error("Error finding invalid email contacts:", error);
      res.status(500).json({ error: error.message || "Failed to find invalid email contacts" });
    }
  });

  // Find contacts with invalid phone formats (protected)
  app.get("/api/contacts/invalid-phones", requireAuth, async (req, res) => {
    try {
      const invalidPhones = await storage.findInvalidPhoneContacts();
      
      const summary = {
        totalInvalidPhones: invalidPhones.length,
        issueBreakdown: invalidPhones.reduce((acc, item) => {
          acc[item.issue] = (acc[item.issue] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        fieldBreakdown: invalidPhones.reduce((acc, item) => {
          acc[item.field] = (acc[item.field] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      };
      
      res.json({ invalidPhones, summary });
    } catch (error: any) {
      console.error("Error finding invalid phone contacts:", error);
      res.status(500).json({ error: error.message || "Failed to find invalid phone contacts" });
    }
  });

  // Send SMS to contact (protected)
  app.post("/api/contacts/:id/send-sms", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { message, phoneType } = req.body;
      
      const contact = await storage.getContactById(id);
      if (!contact) {
        return void res.status(404).json({ error: "Contact not found" });
      }
      
      const phoneNumber = phoneType === 'mobile' ? contact.mobile : contact.phone;
      if (!phoneNumber) {
        return void res.status(400).json({ error: `Contact has no ${phoneType} number` });
      }
      
      const { sendSMS } = await import('../twilio-service');
      const result = await sendSMS(phoneNumber, message);
      
      res.json(result);
    } catch (error: any) {
      console.error("Error sending SMS:", error);
      res.status(500).json({ error: error.message || "Failed to send SMS" });
    }
  });

  // Send WhatsApp to contact (protected)
  app.post("/api/contacts/:id/send-whatsapp", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { message, phoneType } = req.body;
      
      const contact = await storage.getContactById(id);
      if (!contact) {
        return void res.status(404).json({ error: "Contact not found" });
      }
      
      const phoneNumber = phoneType === 'mobile' ? contact.mobile : contact.phone;
      if (!phoneNumber) {
        return void res.status(400).json({ error: `Contact has no ${phoneType} number` });
      }
      
      const { sendWhatsApp } = await import('../twilio-service');
      const result = await sendWhatsApp(phoneNumber, message);
      
      res.json(result);
    } catch (error: any) {
      console.error("Error sending WhatsApp:", error);
      res.status(500).json({ error: error.message || "Failed to send WhatsApp message" });
    }
  });


  // Bulk sync contacts to Resend with filtering (protected)
  app.post("/api/contacts/sync-resend", requireAuth, async (req, res) => {
    try {
      const { 
        onlyOptedIn = true, 
        skipBounced = true, 
        maxContacts 
      } = req.body;
      
      console.log('[Resend Sync] Starting bulk sync to Resend...');
      console.log('[Resend Sync] Filters:', { onlyOptedIn, skipBounced, maxContacts });
      
      const { ResendSyncService } = await import('../resend-sync-service');
      const resendSync = new ResendSyncService(storage as any);
      const result = await resendSync.syncAllContacts(onlyOptedIn, skipBounced, maxContacts);
      
      console.log(`[Resend Sync] Complete - Synced: ${result.synced}, Errors: ${result.errors}, Skipped: ${result.skipped}, Filtered: ${result.filtered}`);
      res.json(result);
    } catch (error: any) {
      console.error("Error syncing contacts to Resend:", error);
      res.status(500).json({ error: error.message || "Failed to sync contacts" });
    }
  });

  // Get all audiences (protected)
  app.get("/api/audiences", requireAuth, async (req, res) => {
    try {
      const audiences = await storage.getAllAudiences();
      res.json(audiences);
    } catch (error: any) {
      console.error("Error fetching audiences:", error);
      res.status(500).json({ error: "Failed to fetch audiences" });
    }
  });

  // Create audience (protected)
  app.post("/api/audiences", requireAuth, async (req, res) => {
    try {
      const { name, description } = req.body;
      
      if (!name) {
        return void res.status(400).json({ error: "Audience name is required" });
      }

      // Create in Resend first
      const { ResendSyncService } = await import('../resend-sync-service');
      const resendSync = new ResendSyncService(storage as any);
      const resendAudienceId = await resendSync.createAudience(name);

      // Create in our database
      const audience = await storage.createAudience({
        name,
        description: description || null,
        resendAudienceId,
      });

      res.json(audience);
    } catch (error: any) {
      console.error("Error creating audience:", error);
      res.status(500).json({ error: error.message || "Failed to create audience" });
    }
  });

  // Delete audience (protected)
  app.delete("/api/audiences/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const audience = await storage.getAudienceById(id);
      
      if (!audience) {
        return void res.status(404).json({ error: "Audience not found" });
      }

      // Delete from Resend if it exists there
      if (audience.resendAudienceId) {
        const { ResendSyncService } = await import('../resend-sync-service');
        const resendSync = new ResendSyncService(storage as any);
        await resendSync.deleteAudience(audience.resendAudienceId);
      }

      // Delete from our database
      await storage.deleteAudience(id);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting audience:", error);
      res.status(500).json({ error: error.message || "Failed to delete audience" });
    }
  });

  // Add contacts to audience (protected)
  app.post("/api/audiences/:id/contacts", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { contactIds } = req.body;

      if (!Array.isArray(contactIds) || contactIds.length === 0) {
        return void res.status(400).json({ error: "contactIds array is required" });
      }

      const audience = await storage.getAudienceById(id);
      if (!audience) {
        return void res.status(404).json({ error: "Audience not found" });
      }

      const { ResendSyncService } = await import('../resend-sync-service');
      const resendSync = new ResendSyncService(storage as any);

      let added = 0;
      let errors = 0;

      for (const contactId of contactIds) {
        try {
          const contact = await storage.getContactById(contactId);
          if (!contact) {
            errors++;
            continue;
          }

          // Add to our database
          await storage.addContactToAudience(contactId, id);

          // Add to Resend if audience has Resend ID
          if (audience.resendAudienceId) {
            await resendSync.addContactToAudience(contact, audience.resendAudienceId);
          }

          added++;
        } catch (error) {
          console.error(`Error adding contact ${contactId} to audience:`, error);
          errors++;
        }
      }

      // Update contact count
      await storage.updateAudienceContactCount(id);

      res.json({ added, errors, total: contactIds.length });
    } catch (error: any) {
      console.error("Error adding contacts to audience:", error);
      res.status(500).json({ error: error.message || "Failed to add contacts to audience" });
    }
  });

  // Remove contact from audience (protected)
  app.delete("/api/audiences/:audienceId/contacts/:contactId", requireAuth, async (req, res) => {
    try {
      const { audienceId, contactId } = req.params;

      const audience = await storage.getAudienceById(audienceId);
      if (!audience) {
        return void res.status(404).json({ error: "Audience not found" });
      }

      const contact = await storage.getContactById(contactId);
      if (!contact) {
        return void res.status(404).json({ error: "Contact not found" });
      }

      // Remove from our database
      await storage.removeContactFromAudience(contactId, audienceId);

      // Remove from Resend if audience has Resend ID
      if (audience.resendAudienceId) {
        const { ResendSyncService } = await import('../resend-sync-service');
        const resendSync = new ResendSyncService(storage as any);
        await resendSync.removeContactFromAudience(contact, audience.resendAudienceId);
      }

      // Update contact count
      await storage.updateAudienceContactCount(audienceId);

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error removing contact from audience:", error);
      res.status(500).json({ error: error.message || "Failed to remove contact from audience" });
    }
  });

  // Get contacts in an audience (protected)
  app.get("/api/audiences/:id/contacts", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const contacts = await storage.getContactsByAudienceId(id);
      res.json(contacts);
    } catch (error: any) {
      console.error("Error fetching audience contacts:", error);
      res.status(500).json({ error: "Failed to fetch audience contacts" });
    }
  });

  // Get audiences for a contact (protected)
  app.get("/api/contacts/:id/audiences", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const audiences = await storage.getAudiencesByContactId(id);
      res.json(audiences);
    } catch (error: any) {
      console.error("Error fetching contact audiences:", error);
      res.status(500).json({ error: "Failed to fetch contact audiences" });
    }
  });

  // Enrich single contact with Surfe (protected)
  app.post("/api/contacts/:id/enrich", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { SurfeService } = await import('../surfe-service');
      const surfeService = new SurfeService(storage);
      
      if (!surfeService.isConfigured()) {
        return void res.status(400).json({ error: "Surfe API key not configured" });
      }
      
      await surfeService.enrichContact(id);
      const enrichedContact = await storage.getContactById(id);
      res.json(enrichedContact);
    } catch (error: any) {
      console.error("Error enriching contact:", error);
      res.status(500).json({ error: error.message || "Failed to enrich contact" });
    }
  });

  // Bulk enrich contacts with Surfe (protected)
  app.post("/api/contacts/enrich/bulk", requireAuth, async (req, res) => {
    try {
      const { contactIds } = req.body;
      
      if (!Array.isArray(contactIds) || contactIds.length === 0) {
        return void res.status(400).json({ error: "contactIds array is required" });
      }
      
      const { SurfeService } = await import('../surfe-service');
      const surfeService = new SurfeService(storage);
      
      if (!surfeService.isConfigured()) {
        return void res.status(400).json({ error: "Surfe API key not configured" });
      }
      
      const result = await surfeService.enrichContactsBatch(contactIds);
      res.json(result);
    } catch (error: any) {
      console.error("Error enriching contacts:", error);
      res.status(500).json({ error: error.message || "Failed to enrich contacts" });
    }
  });

  // Get Surfe enrichment status (protected)
  app.get("/api/contacts/:id/enrich/status", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { SurfeService } = await import('../surfe-service');
      const surfeService = new SurfeService(storage);
      
      const status = await surfeService.getEnrichmentStatus(id);
      res.json({ status });
    } catch (error: any) {
      console.error("Error getting enrichment status:", error);
      res.status(500).json({ error: error.message || "Failed to get enrichment status" });
    }
  });

  // Webhook endpoint for Surfe to send new leads (public)
  app.post("/api/webhooks/surfe/leads", async (req, res) => {
    try {
      console.log('[Surfe Webhook] Received new lead(s)');
      const { SurfeService } = await import('../surfe-service');
      const surfeService = new SurfeService(storage);
      
      if (!surfeService.isConfigured()) {
        return void res.status(400).json({ error: "Surfe API key not configured" });
      }

      // Handle single lead or batch
      const leads = Array.isArray(req.body) ? req.body : [req.body];
      
      const result = await surfeService.importLeadsBatch(leads);
      
      console.log(`[Surfe Webhook] Processed ${leads.length} lead(s): ${result.imported} imported, ${result.updated} updated, ${result.failed} failed`);
      
      res.json({
        success: true,
        ...result,
        total: leads.length,
      });
    } catch (error: any) {
      console.error("Error processing Surfe webhook:", error);
      res.status(500).json({ error: error.message || "Failed to process Surfe leads" });
    }
  });

  // Manual import of Surfe leads (protected)
  app.post("/api/surfe/import-leads", requireAuth, async (req, res) => {
    try {
      const { leads } = req.body;
      
      if (!Array.isArray(leads) || leads.length === 0) {
        return void res.status(400).json({ error: "leads array is required" });
      }

      const { SurfeService } = await import('../surfe-service');
      const surfeService = new SurfeService(storage);
      
      if (!surfeService.isConfigured()) {
        return void res.status(400).json({ error: "Surfe API key not configured" });
      }

      const result = await surfeService.importLeadsBatch(leads);
      
      res.json({
        success: true,
        ...result,
        total: leads.length,
      });
    } catch (error: any) {
      console.error("Error importing Surfe leads:", error);
      res.status(500).json({ error: error.message || "Failed to import Surfe leads" });
    }
  });

  // Import from CSV (protected)
  app.post("/api/surfe/import-csv", requireAuth, async (req, res) => {
    try {
      const { csvData } = req.body;
      
      if (!csvData || typeof csvData !== 'string') {
        return void res.status(400).json({ error: "csvData string is required" });
      }

      const { SurfeService } = await import('../surfe-service');
      const surfeService = new SurfeService(storage);
      
      if (!surfeService.isConfigured()) {
        return void res.status(400).json({ error: "Surfe API key not configured" });
      }

      const result = await surfeService.importFromCSV(csvData);
      
      console.log(`[Surfe CSV Import] ${result.imported} imported, ${result.updated} updated, ${result.failed} failed`);
      
      res.json({
        success: true,
        ...result,
      });
    } catch (error: any) {
      console.error("Error importing CSV:", error);
      res.status(500).json({ error: error.message || "Failed to import CSV" });
    }
  });

  // Import from JSON (protected)
  app.post("/api/surfe/import-json", requireAuth, async (req, res) => {
    try {
      const { jsonData } = req.body;
      
      if (!jsonData || typeof jsonData !== 'string') {
        return void res.status(400).json({ error: "jsonData string is required" });
      }

      const { SurfeService } = await import('../surfe-service');
      const surfeService = new SurfeService(storage);
      
      if (!surfeService.isConfigured()) {
        return void res.status(400).json({ error: "Surfe API key not configured" });
      }

      const result = await surfeService.importFromJSON(jsonData);
      
      console.log(`[Surfe JSON Import] ${result.imported} imported, ${result.updated} updated, ${result.failed} failed`);
      
      res.json({
        success: true,
        ...result,
      });
    } catch (error: any) {
      console.error("Error importing JSON:", error);
      res.status(500).json({ error: error.message || "Failed to import JSON" });
    }
  });

  // Find duplicate contacts (protected)
  app.get("/api/contacts/duplicates", requireAuth, async (req, res) => {
    try {
      console.log('[Duplicates] Finding duplicate contacts...');
      const duplicates = await storage.findDuplicateContacts();
      
      const totalDuplicates = duplicates.length;
      const totalRecordsToDelete = duplicates.reduce((sum, dup) => sum + (dup.count - 1), 0);
      
      console.log(`[Duplicates] Found ${totalDuplicates} duplicate emails (${totalRecordsToDelete} records to delete)`);
      
      res.json({
        duplicates,
        summary: {
          totalDuplicateEmails: totalDuplicates,
          totalRecordsToDelete,
        },
      });
    } catch (error: any) {
      console.error("Error finding duplicates:", error);
      res.status(500).json({ error: error.message || "Failed to find duplicates" });
    }
  });

  // Auto-populate country for contacts without country data (protected)
  app.post("/api/contacts/auto-populate-countries", requireAuth, async (req, res) => {
    try {
      console.log('[Country Auto-Populate] Starting country backfill...');
      const { autoDetectCountry } = await import('../phone-country-utils');
      
      // Get all contacts without country data
      const allContacts = await storage.getAllContacts();
      const contactsWithoutCountry = allContacts.filter(c => !c.country || !c.countryCode);
      
      console.log(`[Country Auto-Populate] Found ${contactsWithoutCountry.length} contacts without country data`);
      
      let updated = 0;
      let failed = 0;
      
      // Process in batches to avoid overwhelming the system
      const batchSize = 100;
      for (let i = 0; i < contactsWithoutCountry.length; i += batchSize) {
        const batch = contactsWithoutCountry.slice(i, i + batchSize);
        
        await Promise.all(batch.map(async (contact) => {
          try {
            const countryInfo = autoDetectCountry({
              existingCountry: contact.country,
              existingCountryCode: contact.countryCode,
              phone: contact.phone,
              mobile: contact.mobile,
            });
            
            if (countryInfo) {
              await storage.updateContact(contact.id, {
                country: countryInfo.country,
                countryCode: countryInfo.countryCode,
              });
              updated++;
              if (updated % 100 === 0) {
                console.log(`[Country Auto-Populate] Progress: ${updated} contacts updated...`);
              }
            }
          } catch (error) {
            console.error(`[Country Auto-Populate] Failed to update ${contact.email}:`, error);
            failed++;
          }
        }));
        
        // Small delay between batches
        if (i + batchSize < contactsWithoutCountry.length) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
      
      console.log(`[Country Auto-Populate] Complete - Updated: ${updated}, Failed: ${failed}`);
      res.json({ 
        totalProcessed: contactsWithoutCountry.length,
        updated,
        failed,
        message: `Successfully populated country for ${updated} contacts`
      });
    } catch (error: any) {
      console.error("Error auto-populating countries:", error);
      res.status(500).json({ error: error.message || "Failed to auto-populate countries" });
    }
  });

  // Delete duplicate contacts (protected)
  app.post("/api/contacts/duplicates/delete", requireAuth, async (req, res) => {
    try {
      const { strategy } = req.body;
      
      if (strategy && strategy !== 'keep-newest' && strategy !== 'keep-oldest') {
        return void res.status(400).json({ error: "strategy must be 'keep-newest' or 'keep-oldest'" });
      }

      console.log(`[Duplicates] Starting duplicate cleanup with strategy: ${strategy || 'keep-newest'}`);
      
      const result = await storage.deleteDuplicateContacts(strategy || 'keep-newest');
      
      console.log(`[Duplicates] Cleanup complete - Deleted: ${result.deleted}, Kept: ${result.kept}`);
      
      res.json({
        success: true,
        ...result,
        strategy: strategy || 'keep-newest',
      });
    } catch (error: any) {
      console.error("Error deleting duplicates:", error);
      res.status(500).json({ error: error.message || "Failed to delete duplicates" });
    }
  });

  // Get Resend metrics (protected)
  app.get("/api/resend/metrics", requireAuth, async (req, res) => {
    try {
      const { ResendSyncService } = await import('../resend-sync-service');
      const resendSync = new ResendSyncService(storage as any);
      
      // Get all contacts from database
      const allContacts = await storage.getAllContacts();
      
      // Calculate metrics
      const totalContacts = allContacts.length;
      const syncedContacts = allContacts.filter(c => c.resendContactId).length;
      const pendingSync = totalContacts - syncedContacts;
      const hardBounces = allContacts.filter(c => c.bounceStatus === 'hard').length;
      const softBounces = allContacts.filter(c => c.bounceStatus === 'soft').length;
      const delivered = allContacts.filter(c => c.deliveryStatus === 'delivered').length;
      const unsubscribed = allContacts.filter(c => c.unsubscribed).length;
      const marketingOptIn = allContacts.filter(c => c.marketingOptIn).length;
      
      // Get audience info from Resend
      let audienceInfo = null;
      try {
        const audienceId = await resendSync.getOrCreateAudience();
        const { Resend } = await import('resend');
        const resend = new Resend(process.env.RESEND_API_KEY);
        const audienceResponse = await resend.audiences.get(audienceId);
        
        if (!audienceResponse.error && audienceResponse.data) {
          audienceInfo = {
            id: audienceResponse.data.id,
            name: audienceResponse.data.name,
            created_at: audienceResponse.data.created_at,
          };
        }
      } catch (error) {
        console.error("Error fetching Resend audience:", error);
      }
      
      res.json({
        database: {
          totalContacts,
          syncedContacts,
          pendingSync,
          hardBounces,
          softBounces,
          delivered,
          unsubscribed,
          marketingOptIn,
          syncRate: totalContacts > 0 ? ((syncedContacts / totalContacts) * 100).toFixed(1) : '0',
          deliveryRate: syncedContacts > 0 ? ((delivered / syncedContacts) * 100).toFixed(1) : '0',
          bounceRate: syncedContacts > 0 ? (((hardBounces + softBounces) / syncedContacts) * 100).toFixed(1) : '0',
        },
        audience: audienceInfo,
        lastUpdated: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error("Error fetching Resend metrics:", error);
      res.status(500).json({ error: error.message || "Failed to fetch Resend metrics" });
    }
  });

  // Resend webhook for delivery events (public but verified)
  app.post("/api/webhooks/resend", async (req, res) => {
    try {
      // Verify webhook signature for security
      const signature = req.headers['resend-signature'] as string;
      const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
      
      if (webhookSecret && signature) {
        const crypto = await import('crypto');
        const payload = JSON.stringify(req.body);
        const expectedSignature = crypto
          .createHmac('sha256', webhookSecret)
          .update(payload)
          .digest('hex');
        
        if (signature !== expectedSignature) {
          console.error('[Resend Webhook] Invalid signature');
          return void res.status(401).json({ error: 'Invalid webhook signature' });
        }
      } else if (webhookSecret) {
        console.error('[Resend Webhook] Missing signature');
        return void res.status(401).json({ error: 'Missing webhook signature' });
      }
      
      const event = req.body;
      console.log('[Resend Webhook] Verified event:', event.type);
      
      const { ResendSyncService } = await import('../resend-sync-service');
      const resendSync = new ResendSyncService(storage as any);
      await resendSync.handleWebhookEvent(event);
      
      res.json({ success: true });
    } catch (error: any) {
      console.error("[Resend Webhook] Error:", error);
      res.status(500).json({ error: "Failed to process webhook" });
    }
  });

  // Sender Addresses Routes
  
  // Get all sender addresses (protected)
  app.get("/api/sender-addresses", requireAuth, async (req, res) => {
    try {
      const addresses = await storage.getAllSenderAddresses();
      res.json(addresses);
    } catch (error) {
      console.error("Error fetching sender addresses:", error);
      res.status(500).json({ error: "Failed to fetch sender addresses" });
    }
  });

  // Create sender address (protected)
  app.post("/api/sender-addresses", requireAuth, async (req, res) => {
    try {
      console.log("[Sender Address] Received request body:", req.body);
      
      const { name, email, domain, isDefault, isVerified } = req.body;
      
      // Trim values first
      const trimmedName = (name || '').trim();
      const trimmedEmail = (email || '').trim().toLowerCase();
      
      // Basic validation on trimmed values
      if (!trimmedName) {
        return void res.status(400).json({ error: "Sender name is required" });
      }
      if (!trimmedEmail) {
        return void res.status(400).json({ error: "Sender email is required" });
      }
      
      // Email format validation on trimmed value
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        return void res.status(400).json({ error: "Invalid email format" });
      }
      
      const senderData = {
        name: trimmedName,
        email: trimmedEmail,
        domain: (domain || trimmedEmail.split('@')[1]).toLowerCase(),
        isDefault: isDefault || false,
        isVerified: isVerified || false,
      };
      
      console.log("[Sender Address] Creating with data:", senderData);
      const address = await storage.createSenderAddress(senderData);
      console.log("[Sender Address] Successfully created:", address.id);
      
      res.json(address);
    } catch (error: any) {
      console.error("[Sender Address] Error creating sender address:", error);
      
      // Check for unique constraint violation
      if (error.message?.includes('unique') || error.code === '23505') {
        return void res.status(400).json({ error: "This email address already exists. Each sender email must be unique." });
      }
      
      res.status(400).json({ error: error.message || "Failed to create sender address" });
    }
  });

  // Set default sender address (protected)
  app.put("/api/sender-addresses/:id/set-default", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.setDefaultSenderAddress(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error setting default sender:", error);
      res.status(500).json({ error: "Failed to set default sender" });
    }
  });

  // Delete sender address (protected)
  app.delete("/api/sender-addresses/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteSenderAddress(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting sender address:", error);
      res.status(500).json({ error: "Failed to delete sender address" });
    }
  });

  // ========== Contact Lists Routes ==========

  // Get all contact lists (protected)
  app.get("/api/contact-lists", requireAuth, async (req, res) => {
    try {
      const lists = await storage.getAllContactLists();
      res.json(lists);
    } catch (error) {
      console.error("Error fetching contact lists:", error);
      res.status(500).json({ error: "Failed to fetch contact lists" });
    }
  });

  // Create contact list (protected)
  app.post("/api/contact-lists", requireAuth, async (req, res) => {
    try {
      const { name, description, filterCriteria } = req.body;
      const list = await storage.createContactList({ name, description, filterCriteria });
      res.json(list);
    } catch (error: any) {
      console.error("Error creating contact list:", error);
      res.status(400).json({ error: error.message || "Failed to create contact list" });
    }
  });

  // Update contact list (protected)
  app.put("/api/contact-lists/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const list = await storage.updateContactList(id, req.body);
      res.json(list);
    } catch (error: any) {
      console.error("Error updating contact list:", error);
      res.status(400).json({ error: error.message || "Failed to update contact list" });
    }
  });

  // Delete contact list (protected)
  app.delete("/api/contact-lists/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteContactList(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting contact list:", error);
      res.status(500).json({ error: "Failed to delete contact list" });
    }
  });

  // Add contact to list (protected)
  app.post("/api/contact-lists/:id/contacts", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { contactId } = req.body;
      const member = await storage.addContactToList(id, contactId);
      res.json(member);
    } catch (error: any) {
      console.error("Error adding contact to list:", error);
      res.status(400).json({ error: error.message || "Failed to add contact to list" });
    }
  });

  // Remove contact from list (protected)
  app.delete("/api/contact-lists/:id/contacts/:contactId", requireAuth, async (req, res) => {
    try {
      const { id, contactId } = req.params;
      await storage.removeContactFromList(id, contactId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing contact from list:", error);
      res.status(500).json({ error: "Failed to remove contact from list" });
    }
  });

  // Get contacts in a list (protected)
  app.get("/api/contact-lists/:id/contacts", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const contacts = await storage.getContactsByListId(id);
      res.json(contacts);
    } catch (error) {
      console.error("Error fetching list contacts:", error);
      res.status(500).json({ error: "Failed to fetch list contacts" });
    }
  });

  // Filter contacts by email domain (protected)
  app.get("/api/contacts/filter-by-domain", requireAuth, async (req, res) => {
    try {
      const { domain } = req.query;
      if (!domain) {
        return void res.status(400).json({ error: "Domain parameter is required" });
      }
      const contacts = await storage.filterContactsByDomain(domain as string);
      res.json(contacts);
    } catch (error) {
      console.error("Error filtering contacts by domain:", error);
      res.status(500).json({ error: "Failed to filter contacts" });
    }
  });

  // Workflow Automation Routes
  
  // Get all workflows (protected)
  app.get("/api/workflows", requireAuth, async (req, res) => {
    try {
      const workflows = await storage.getAllWorkflows();
      res.json(workflows);
    } catch (error) {
      console.error("Error fetching workflows:", error);
      res.status(500).json({ error: "Failed to fetch workflows" });
    }
  });

  // Get workflow by ID (protected)
  app.get("/api/workflows/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const workflow = await storage.getWorkflowById(id);
      if (!workflow) {
        return void res.status(404).json({ error: "Workflow not found" });
      }
      const steps = await storage.getWorkflowStepsByWorkflowId(id);
      res.json({ ...workflow, steps });
    } catch (error) {
      console.error("Error fetching workflow:", error);
      res.status(500).json({ error: "Failed to fetch workflow" });
    }
  });

  // Create workflow (protected)
  app.post("/api/workflows", requireAuth, async (req, res) => {
    try {
      const { steps, ...workflowData } = req.body;
      const workflow = await storage.createWorkflow(workflowData);
      
      // Create workflow steps
      if (steps && Array.isArray(steps)) {
        for (const step of steps) {
          await storage.createWorkflowStep({
            workflowId: workflow.id,
            ...step
          });
        }
      }
      
      res.json(workflow);
    } catch (error: any) {
      console.error("Error creating workflow:", error);
      res.status(400).json({ error: error.message || "Failed to create workflow" });
    }
  });

  // Update workflow (protected)
  app.put("/api/workflows/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { steps, ...workflowData } = req.body;
      
      const workflow = await storage.updateWorkflow(id, workflowData);
      
      // Update workflow steps if provided
      if (steps && Array.isArray(steps)) {
        // Delete existing steps
        await storage.deleteWorkflowStepsByWorkflowId(id);
        
        // Create new steps
        for (const step of steps) {
          await storage.createWorkflowStep({
            workflowId: id,
            ...step
          });
        }
      }
      
      res.json(workflow);
    } catch (error: any) {
      console.error("Error updating workflow:", error);
      res.status(400).json({ error: error.message || "Failed to update workflow" });
    }
  });

  // Delete workflow (protected)
  app.delete("/api/workflows/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteWorkflowStepsByWorkflowId(id);
      await storage.deleteWorkflow(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting workflow:", error);
      res.status(500).json({ error: "Failed to delete workflow" });
    }
  });

  // Get workflow executions (protected)
  app.get("/api/workflows/:id/executions", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const executions = await storage.getWorkflowExecutionsByWorkflowId(id);
      res.json(executions);
    } catch (error) {
      console.error("Error fetching workflow executions:", error);
      res.status(500).json({ error: "Failed to fetch workflow executions" });
    }
  });

  // Get contact workflow executions (protected)
  app.get("/api/contacts/:contactId/workflow-executions", requireAuth, async (req, res) => {
    try {
      const { contactId } = req.params;
      const executions = await storage.getWorkflowExecutionsByContactId(contactId);
      res.json(executions);
    } catch (error) {
      console.error("Error fetching contact workflow executions:", error);
      res.status(500).json({ error: "Failed to fetch contact workflow executions" });
    }
  });

  // Social Media Image Upload
  const multer = await import('multer');
  
  // Ensure the upload directory exists
  const uploadDir = path.resolve(import.meta.dirname, 'public', 'images', 'social-media');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  
  const socialMediaStorage = multer.default.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
  });
  
  const socialMediaUpload = multer.default({
    storage: socialMediaStorage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
      // Only allow images
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed'));
      }
    }
  });

  app.post("/api/social-media/upload-image", requireAuth, socialMediaUpload.single('image'), (req, res) => {
    try {
      if (!req.file) {
        return void res.status(400).json({ error: "No image file uploaded" });
      }
      
      // Return the public URL for the uploaded image
      const host = req.get('host');
      const protocol = req.protocol;
      const imageUrl = `${protocol}://${host}/images/social-media/${req.file.filename}`;
      
      res.json({ 
        success: true, 
        imageUrl,
        filename: req.file.filename
      });
    } catch (error: any) {
      console.error("Error uploading social media image:", error);
      res.status(500).json({ error: error.message || "Failed to upload image" });
    }
  });

  // Social Media Routes
  const { socialMediaService } = await import('../social-media-service');
  const { insertSocialMediaPostSchema, insertSocialMediaScheduleSchema } = await import('@workspace/db');

  // Comprehensive diagnostic check
  app.get("/api/social-media/diagnostics", requireAuth, async (req, res) => {
    const diagnostics: any = {
      timestamp: new Date().toISOString(),
      twitter: { configured: false, working: false, error: null },
      linkedin: { configured: false, working: false, error: null },
      facebook: { configured: false, working: false, error: null },
    };

    // Check Twitter
    try {
      if (process.env.TWITTER_CONSUMER_KEY && 
          process.env.TWITTER_CONSUMER_SECRET &&
          process.env.TWITTER_ACCESS_TOKEN &&
          process.env.TWITTER_ACCESS_TOKEN_SECRET) {
        diagnostics.twitter.configured = true;
        
        const { TwitterApi } = await import('twitter-api-v2');
        const client = new TwitterApi({
          appKey: process.env.TWITTER_CONSUMER_KEY,
          appSecret: process.env.TWITTER_CONSUMER_SECRET,
          accessToken: process.env.TWITTER_ACCESS_TOKEN,
          accessSecret: process.env.TWITTER_ACCESS_TOKEN_SECRET,
        });

        const user = await client.v2.me();
        diagnostics.twitter.working = true;
        diagnostics.twitter.username = user.data.username;
        diagnostics.twitter.name = user.data.name;
      }
    } catch (error: any) {
      diagnostics.twitter.error = error.message;
      diagnostics.twitter.errorCode = error.code || error.statusCode;
    }

    // Check LinkedIn
    try {
      const linkedinToken = await storage.getSetting('linkedin_social_access_token');
      const linkedinUrn = await storage.getSetting('linkedin_person_urn');
      
      if (linkedinToken && linkedinUrn) {
        diagnostics.linkedin.configured = true;
        diagnostics.linkedin.personUrn = linkedinUrn;
        // Could test API here but tokens might be expired
      }
    } catch (error: any) {
      diagnostics.linkedin.error = error.message;
    }

    // Check Facebook
    try {
      const fbPageId = await storage.getSetting('facebook_page_id');
      const fbToken = await storage.getSetting('facebook_page_access_token');
      
      if (fbPageId && fbToken) {
        diagnostics.facebook.configured = true;
        diagnostics.facebook.pageId = fbPageId;
        // Could test API here
      }
    } catch (error: any) {
      diagnostics.facebook.error = error.message;
    }

    res.json(diagnostics);
  });

  // Test Twitter connection
  app.get("/api/social-media/test-twitter", requireAuth, async (req, res) => {
    try {
      const { TwitterApi } = await import('twitter-api-v2');
      
      // Read credentials from storage first, fall back to env vars
      const consumerKey = await storage.getSetting('twitter_consumer_key') || process.env.TWITTER_CONSUMER_KEY;
      const consumerSecret = await storage.getSetting('twitter_consumer_secret') || process.env.TWITTER_CONSUMER_SECRET;
      const accessToken = await storage.getSetting('twitter_access_token') || process.env.TWITTER_ACCESS_TOKEN;
      const accessSecret = await storage.getSetting('twitter_access_token_secret') || process.env.TWITTER_ACCESS_TOKEN_SECRET;
      
      if (!consumerKey) {
        return void res.json({ 
          status: 'not_configured',
          message: 'Twitter credentials not configured. Please set TWITTER_CONSUMER_KEY secret or save credentials via admin panel.'
        });
      }

      console.log('[Twitter Test] Credentials check:', {
        hasConsumerKey: !!consumerKey,
        hasConsumerSecret: !!consumerSecret,
        hasAccessToken: !!accessToken,
        hasAccessSecret: !!accessSecret,
        usingStorage: !!(await storage.getSetting('twitter_consumer_key')),
      });

      const client = new TwitterApi({
        appKey: consumerKey,
        appSecret: consumerSecret || '',
        accessToken: accessToken || '',
        accessSecret: accessSecret || '',
      });

      // Test by getting user info
      console.log('[Twitter Test] Calling Twitter API v2.me()...');
      const user = await client.v2.me();
      console.log('[Twitter Test] Success! User:', user.data.username);
      
      res.json({
        status: 'success',
        message: 'Twitter API connected successfully',
        username: user.data.username,
        name: user.data.name,
      });
    } catch (error: any) {
      console.error('[Twitter Test] Error details:', {
        message: error.message,
        code: error.code,
        data: error.data,
        errors: error.errors,
      });
      
      // If 401, provide clear remediation steps
      if (error.code === 401) {
        return void res.json({
          status: 'error',
          message: 'Twitter credentials invalid or expired. Please regenerate your API keys and access tokens in Twitter Developer Portal.',
          code: error.code,
          details: 'Your app permissions may have changed. Regenerate both API Key/Secret AND Access Token/Secret with Read & Write permissions.',
        });
      }
      
      res.json({
        status: 'error',
        message: error.message || 'Unknown error',
        code: error.code,
        details: error.data || error.errors || 'No additional details',
      });
    }
  });

  // Get all social media posts
  app.get("/api/social-media/posts", requireAuth, async (req, res) => {
    try {
      const posts = await storage.getAllSocialMediaPosts();
      res.json(posts);
    } catch (error) {
      console.error("Error fetching social media posts:", error);
      res.status(500).json({ error: "Failed to fetch posts" });
    }
  });

  // Get single social media post
  app.get("/api/social-media/posts/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const post = await storage.getSocialMediaPostById(id);
      if (!post) {
        return void res.status(404).json({ error: "Post not found" });
      }
      res.json(post);
    } catch (error) {
      console.error("Error fetching post:", error);
      res.status(500).json({ error: "Failed to fetch post" });
    }
  });

  // Create and post immediately to social media
  app.post("/api/social-media/posts", requireAuth, async (req, res) => {
    try {
      const validatedData = insertSocialMediaPostSchema.parse(req.body);
      
      // Create post record
      const post = await storage.createSocialMediaPost({
        ...validatedData,
        status: 'draft',
      });

      // If no schedule, post immediately
      if (!req.body.scheduledFor) {
        const platforms = validatedData.platforms;
        console.log('[Social Post] Posting to platforms:', platforms);
        const results = await socialMediaService.postToMultiplePlatforms(
          validatedData.content,
          platforms,
          validatedData.mediaUrls as string[] | undefined
        );
        console.log('[Social Post] Results:', JSON.stringify(results, null, 2));

        // Update post with results
        let hasError = false;
        let errorMessage = '';
        const updates: any = { status: 'posted', postedAt: new Date() };

        if (results.twitter) {
          if (results.twitter.success && results.twitter.postId) {
            updates.twitterPostId = results.twitter.postId;
          } else {
            hasError = true;
            errorMessage += `Twitter: ${results.twitter.error}. `;
          }
        }

        if (results.facebook) {
          if (results.facebook.success && results.facebook.postId) {
            updates.facebookPostId = results.facebook.postId;
          } else {
            hasError = true;
            errorMessage += `Facebook: ${results.facebook.error}. `;
          }
        }

        if (results.linkedin) {
          if (results.linkedin.success && results.linkedin.postId) {
            updates.linkedinPostId = results.linkedin.postId;
          } else {
            hasError = true;
            errorMessage += `LinkedIn: ${results.linkedin.error}. `;
          }
        }

        if (hasError) {
          updates.status = 'failed';
          updates.errorMessage = errorMessage.trim();
        }

        const updatedPost = await storage.updateSocialMediaPost(post.id, updates);
        res.json(updatedPost);
      } else {
        // Schedule for later
        const updatedPost = await storage.updateSocialMediaPost(post.id, {
          status: 'scheduled',
          scheduledFor: new Date(req.body.scheduledFor),
        });
        res.json(updatedPost);
      }
    } catch (error: any) {
      console.error("Error creating social media post:", error);
      res.status(400).json({ error: error.message || "Failed to create post" });
    }
  });

  // Update social media post
  app.put("/api/social-media/posts/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const post = await storage.updateSocialMediaPost(id, req.body);
      res.json(post);
    } catch (error) {
      console.error("Error updating post:", error);
      res.status(500).json({ error: "Failed to update post" });
    }
  });

  // Delete social media post
  app.delete("/api/social-media/posts/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteSocialMediaPost(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting post:", error);
      res.status(500).json({ error: "Failed to delete post" });
    }
  });

  // Get all social media schedules
  app.get("/api/social-media/schedules", requireAuth, async (req, res) => {
    try {
      const schedules = await storage.getAllSocialMediaSchedules();
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching schedules:", error);
      res.status(500).json({ error: "Failed to fetch schedules" });
    }
  });

  // Create social media schedule (recurring posts)
  app.post("/api/social-media/schedules", requireAuth, async (req, res) => {
    try {
      const validatedData = insertSocialMediaScheduleSchema.parse(req.body);
      
      // Calculate next run time
      const [hours, minutes] = validatedData.timeOfDay.split(':').map(Number);
      const nextRun = new Date(validatedData.startDate);
      nextRun.setHours(hours, minutes, 0, 0);

      const schedule = await storage.createSocialMediaSchedule({
        ...validatedData,
        nextRun,
      });

      res.json(schedule);
    } catch (error: any) {
      console.error("Error creating schedule:", error);
      res.status(400).json({ error: error.message || "Failed to create schedule" });
    }
  });

  // Update social media schedule
  app.put("/api/social-media/schedules/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const schedule = await storage.updateSocialMediaSchedule(id, req.body);
      res.json(schedule);
    } catch (error) {
      console.error("Error updating schedule:", error);
      res.status(500).json({ error: "Failed to update schedule" });
    }
  });

  // Delete social media schedule
  app.delete("/api/social-media/schedules/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteSocialMediaSchedule(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting schedule:", error);
      res.status(500).json({ error: "Failed to delete schedule" });
    }
  });

  // Get platform status (which platforms are configured)
  app.get("/api/social-media/platforms/status", requireAuth, async (req, res) => {
    try {
      const status = await socialMediaService.getPlatformStatus();
      res.json(status);
    } catch (error) {
      console.error("Error fetching platform status:", error);
      res.status(500).json({ error: "Failed to fetch platform status" });
    }
  });

  // Test LinkedIn connection
  app.post("/api/social-media/test-linkedin", requireAuth, async (req, res) => {
    try {
      const { decryptToken } = await import('../crypto');
      const connection = await storage.getOAuthConnectionByProvider('linkedin-social');
      
      if (!connection || !connection.accessTokenEncrypted) {
        return void res.status(400).json({ 
          success: false, 
          error: 'LinkedIn not connected' 
        });
      }

      const accessToken = decryptToken(connection.accessTokenEncrypted);
      
      // Test by fetching user profile
      const response = await fetch('https://api.linkedin.com/v2/userinfo', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        return void res.json({
          success: false,
          error: `LinkedIn API error: ${response.status} - ${errorText}`,
          details: {
            status: response.status,
            personUrn: connection.accountId,
            tokenLength: accessToken.length,
          }
        });
      }

      const profile = await response.json() as LinkedInOidcProfile;
      
      res.json({
        success: true,
        message: 'LinkedIn connection working!',
        details: {
          personUrn: connection.accountId,
          profileId: profile.sub,
          name: profile.name,
        }
      });
    } catch (error: any) {
      console.error('LinkedIn test error:', error);
      res.json({
        success: false,
        error: error.message || 'Failed to test LinkedIn connection'
      });
    }
  });

  // Test Facebook connection
  app.post("/api/social-media/test-facebook", requireAuth, async (req, res) => {
    try {
      const { decryptToken } = await import('../crypto');
      const connection = await storage.getOAuthConnectionByProvider('facebook-social');
      
      if (!connection || !connection.accessTokenEncrypted) {
        return void res.status(400).json({ 
          success: false, 
          error: 'Facebook not connected' 
        });
      }

      const accessToken = decryptToken(connection.accessTokenEncrypted);
      const pageId = connection.accountId;
      
      // Test by fetching page info
      const response = await fetch(`https://graph.facebook.com/v22.0/${pageId}?fields=name,access_token&access_token=${accessToken}`);

      if (!response.ok) {
        const errorData = await response.json() as FbGraphError;
        return void res.json({
          success: false,
          error: `Facebook API error: ${errorData.error?.message || response.statusText}`,
          details: {
            status: response.status,
            pageId: pageId,
          }
        });
      }

      const pageData = await response.json() as FbPageData;
      
      res.json({
        success: true,
        message: 'Facebook connection working!',
        details: {
          pageId: pageId,
          pageName: pageData.name,
        }
      });
    } catch (error: any) {
      console.error('Facebook test error:', error);
      res.json({
        success: false,
        error: error.message || 'Failed to test Facebook connection'
      });
    }
  });

  // Disconnect LinkedIn
  app.post("/api/social-media/disconnect-linkedin", requireAuth, async (req, res) => {
    try {
      const connection = await storage.getOAuthConnectionByProvider('linkedin-social');
      if (connection) {
        await storage.deleteOAuthConnection(connection.id);
      }
      res.json({ success: true });
    } catch (error: any) {
      console.error('LinkedIn disconnect error:', error);
      res.status(500).json({ error: 'Failed to disconnect LinkedIn' });
    }
  });

  // Disconnect Facebook
  app.post("/api/social-media/disconnect-facebook", requireAuth, async (req, res) => {
    try {
      const connection = await storage.getOAuthConnectionByProvider('facebook-social');
      if (connection) {
        await storage.deleteOAuthConnection(connection.id);
      }
      res.json({ success: true });
    } catch (error: any) {
      console.error('Facebook disconnect error:', error);
      res.status(500).json({ error: 'Failed to disconnect Facebook' });
    }
  });

  // Get email campaign for importing content
  app.get("/api/email-campaigns/:id/for-social", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const campaign = await storage.getEmailCampaignById(id);
      if (!campaign) {
        return void res.status(404).json({ error: "Campaign not found" });
      }
      // Return simplified data for social media posting
      res.json({
        id: campaign.id,
        subject: campaign.subject,
        content: campaign.htmlContent,
        plainText: campaign.textContent,
      });
    } catch (error) {
      console.error("Error fetching campaign for social:", error);
      res.status(500).json({ error: "Failed to fetch campaign" });
    }
  });

  // OAuth Routes - Import at top of file
  const { googleOAuthService, gmailOAuthService, facebookOAuthService, facebookSocialOAuthService, linkedInOAuthService, linkedInSocialOAuthService } = await import('../oauth-service');
  const crypto = await import('crypto');

  // Gmail OAuth - Start flow (gmail.send scope for sending investor emails)
  app.get("/api/oauth/gmail/start", requireAuth, async (req, res) => {
    try {
      const state = crypto.randomBytes(32).toString('hex');
      const codeVerifier = crypto.randomBytes(32).toString('base64url');
      const host = req.get('host');
      const protocol = req.protocol;
      const redirectUri = `${protocol}://${host}/api/oauth/gmail/callback`;

      req.session.oauthState = state;
      req.session.oauthCodeVerifier = codeVerifier;
      req.session.oauthRedirectUri = redirectUri;

      req.session.save((err) => {
        if (err) return void res.status(500).json({ error: "Failed to save session" });
        const authUrl = gmailOAuthService.generateAuthUrl(state, codeVerifier, redirectUri);
        res.redirect(authUrl);
      });
    } catch (error) {
      console.error("[Gmail OAuth] Error starting OAuth flow:", error);
      res.status(500).json({ error: "Failed to start Gmail OAuth flow" });
    }
  });

  // Gmail OAuth - Callback
  app.get("/api/oauth/gmail/callback", async (req, res) => {
    try {
      const { code, state, error } = req.query;
      if (error) return void res.redirect('/admin?oauth=error&provider=gmail&reason=' + error);
      if (!code || !state) return void res.status(400).send("Missing code or state");
      if (state !== req.session.oauthState) return void res.status(400).send("Invalid state");

      const codeVerifier = req.session.oauthCodeVerifier;
      const redirectUri = req.session.oauthRedirectUri;
      if (!codeVerifier || !redirectUri) return void res.status(400).send("Missing session data");

      const tokenResponse = await gmailOAuthService.exchangeCodeForTokens(code as string, codeVerifier, redirectUri);
      await gmailOAuthService.storeTokens(tokenResponse, undefined, req.session.username);

      delete req.session.oauthState;
      delete req.session.oauthCodeVerifier;
      delete req.session.oauthRedirectUri;

      res.redirect('/admin?oauth=success&provider=gmail');
    } catch (error) {
      console.error("[Gmail OAuth] Callback error:", error);
      res.redirect('/admin?oauth=error&provider=gmail');
    }
  });

  // Google OAuth - Start flow
  app.get("/api/oauth/google/start", requireAuth, async (req, res) => {
    try {
      console.log('[Google OAuth] Starting OAuth flow for user:', req.session.username);
      const state = crypto.randomBytes(32).toString('hex');
      const codeVerifier = crypto.randomBytes(32).toString('base64url');
      
      // Build redirect URI from the CURRENT REQUEST to ensure session cookie works
      // (proxy trust is enabled, so req.protocol will be 'https' in production)
      const host = req.get('host');
      const protocol = req.protocol;
      const redirectUri = `${protocol}://${host}/api/oauth/google/callback`;
      
      console.log('[Google OAuth] DEBUG - req.protocol:', req.protocol);
      console.log('[Google OAuth] DEBUG - Host:', host);
      console.log('[Google OAuth] DEBUG - Forced protocol:', protocol);
      console.log('[Google OAuth] DEBUG - Final redirect URI:', redirectUri);
      
      // Store state, verifier, and redirect URI in session
      req.session.oauthState = state;
      req.session.oauthCodeVerifier = codeVerifier;
      req.session.oauthRedirectUri = redirectUri;
      
      console.log('[Google OAuth] Generated state and verifier, session ID:', req.sessionID);
      
      // Save session before redirecting to ensure state is persisted
      req.session.save((err) => {
        if (err) {
          console.error('[Google OAuth] ERROR saving session before redirect:', err);
          return void res.status(500).json({ error: "Failed to save session" });
        }
        
        // Use the dynamic redirect URI that matches the current domain
        const authUrl = googleOAuthService.generateAuthUrl(state, codeVerifier, redirectUri);
        console.log('[Google OAuth] Session saved successfully, state:', state.substring(0, 8) + '...');
        console.log('[Google OAuth] Generated auth URL (first 200 chars):', authUrl.substring(0, 200) + '...');
        console.log('[Google OAuth] Redirecting to Google...');
        res.redirect(authUrl);
      });
    } catch (error) {
      console.error("[Google OAuth] ERROR starting OAuth flow:", error);
      res.status(500).json({ error: "Failed to start OAuth flow" });
    }
  });

  // Google OAuth - Callback
  app.get("/api/oauth/google/callback", async (req, res) => {
    try {
      const { code, state, error } = req.query;
      
      console.log('[Google OAuth Callback] ========== START ==========');
      console.log('[Google OAuth Callback] Session ID:', req.sessionID);
      console.log('[Google OAuth Callback] Session data:', {
        oauthState: req.session.oauthState,
        hasCodeVerifier: !!req.session.oauthCodeVerifier,
        username: req.session.username
      });
      console.log('[Google OAuth Callback] Query params:', { 
        hasCode: !!code, 
        hasState: !!state,
        hasError: !!error,
        receivedState: state ? String(state).substring(0, 8) + '...' : 'NONE',
        sessionState: req.session.oauthState ? String(req.session.oauthState).substring(0, 8) + '...' : 'NONE',
        stateMatch: state === req.session.oauthState
      });
      
      if (error) {
        console.error('[Google OAuth] Google returned error:', error);
        return void res.redirect('/admin?oauth=error&provider=google&reason=' + error);
      }
      
      if (!code || !state) {
        console.error('[Google OAuth] Missing parameters:', { code: !!code, state: !!state });
        return void res.status(400).send("Missing code or state");
      }
      
      // Verify state
      if (state !== req.session.oauthState) {
        console.error('[Google OAuth] *** STATE MISMATCH ***');
        console.error('[Google OAuth] Received state:', state);
        console.error('[Google OAuth] Expected state:', req.session.oauthState);
        console.error('[Google OAuth] Session ID:', req.sessionID);
        console.error('[Google OAuth] All session keys:', Object.keys(req.session));
        return void res.status(400).send("Invalid state - session may have expired. Please try connecting again.");
      }
      
      const codeVerifier = req.session.oauthCodeVerifier;
      if (!codeVerifier) {
        return void res.status(400).send("Missing code verifier");
      }
      
      // Get the redirect URI from session (must match the one used in authorization)
      const redirectUri = req.session.oauthRedirectUri;
      console.log('[Google OAuth] Using redirect URI from session for token exchange:', redirectUri);
      
      if (!redirectUri) {
        console.error('[Google OAuth] Missing redirect URI in session');
        return void res.status(400).send("Missing redirect URI - session may have expired");
      }
      
      // Exchange code for tokens using the same redirect URI
      const tokenResponse = await googleOAuthService.exchangeCodeForTokens(
        code as string,
        codeVerifier,
        redirectUri
      );
      
      // Store tokens
      await googleOAuthService.storeTokens(
        tokenResponse,
        undefined,
        req.session.username
      );
      
      // Clear session OAuth data
      delete req.session.oauthState;
      delete req.session.oauthCodeVerifier;
      delete req.session.oauthRedirectUri;
      
      // Redirect to admin with success
      res.redirect('/admin?oauth=success&provider=google');
    } catch (error) {
      console.error("Error in Google OAuth callback:", error);
      res.redirect('/admin?oauth=error&provider=google');
    }
  });

  // Facebook OAuth - Start flow
  app.get("/api/oauth/facebook/start", requireAuth, async (req, res) => {
    try {
      const state = crypto.randomBytes(32).toString('hex');
      const codeVerifier = crypto.randomBytes(32).toString('base64url');
      
      // Build redirect URI from the incoming request to ensure session cookie works
      // (proxy trust is enabled, so req.protocol will be 'https' in production)
      const host = req.get('host');
      const protocol = req.protocol;
      const redirectUri = `${protocol}://${host}/api/oauth/facebook/callback`;
      
      console.log('[Facebook OAuth] DEBUG - req.protocol:', req.protocol);
      console.log('[Facebook OAuth] DEBUG - Host:', host);
      console.log('[Facebook OAuth] DEBUG - Forced protocol:', protocol);
      console.log('[Facebook OAuth] DEBUG - Final redirect URI:', redirectUri);
      
      // Store state, verifier, and redirect URI in session
      req.session.oauthState = state;
      req.session.oauthCodeVerifier = codeVerifier;
      req.session.oauthRedirectUri = redirectUri;
      
      // Save session before redirecting to ensure state is persisted
      req.session.save((err) => {
        if (err) {
          console.error('Error saving session before OAuth redirect:', err);
          return void res.status(500).json({ error: "Failed to save session" });
        }
        
        const authUrl = facebookOAuthService.generateAuthUrl(state, codeVerifier, redirectUri);
        console.log('[Facebook OAuth] Session saved, redirecting with state:', state.substring(0, 8) + '...');
        console.log('[Facebook OAuth] Generated auth URL:', authUrl.substring(0, 200) + '...');
        res.redirect(authUrl);
      });
    } catch (error) {
      console.error("Error starting Facebook OAuth:", error);
      res.status(500).json({ error: "Failed to start OAuth flow" });
    }
  });

  // Facebook OAuth - Callback
  app.get("/api/oauth/facebook/callback", async (req, res) => {
    try {
      const { code, state } = req.query;
      
      console.log('[Facebook OAuth Callback] Received:', { 
        hasCode: !!code, 
        hasState: !!state,
        receivedState: state,
        sessionState: req.session.oauthState,
        stateMatch: state === req.session.oauthState,
        sessionId: req.sessionID
      });
      
      if (!code || !state) {
        console.error('[Facebook OAuth] Missing parameters:', { code: !!code, state: !!state });
        return void res.status(400).send("Missing code or state");
      }
      
      // Verify state
      if (state !== req.session.oauthState) {
        console.error('[Facebook OAuth] State mismatch:', { 
          received: state, 
          expected: req.session.oauthState,
          sessionId: req.sessionID
        });
        return void res.status(400).send("Invalid state - session may have expired. Please try connecting again.");
      }
      
      const codeVerifier = req.session.oauthCodeVerifier;
      if (!codeVerifier) {
        return void res.status(400).send("Missing code verifier");
      }
      
      // Get the redirect URI from session (must match the one used in authorization)
      const redirectUri = req.session.oauthRedirectUri;
      console.log('[Facebook OAuth] Using redirect URI from session:', redirectUri);
      
      // Exchange code for tokens
      const tokenResponse = await facebookOAuthService.exchangeCodeForTokens(
        code as string,
        codeVerifier,
        redirectUri
      );
      
      // Store tokens
      await facebookOAuthService.storeTokens(
        tokenResponse,
        undefined,
        req.session.username
      );
      
      // Clear session OAuth data
      delete req.session.oauthState;
      delete req.session.oauthCodeVerifier;
      
      // Redirect to admin with success
      res.redirect('/admin?oauth=success&provider=facebook');
    } catch (error) {
      console.error("Error in Facebook OAuth callback:", error);
      res.redirect('/admin?oauth=error&provider=facebook');
    }
  });

  // Facebook Social Media OAuth - Start flow
  app.get("/api/oauth/facebook-social/start", requireAuth, async (req, res) => {
    try {
      console.log('[Facebook Social OAuth] Starting OAuth flow for social posting');
      const state = crypto.randomBytes(32).toString('hex');
      const codeVerifier = crypto.randomBytes(32).toString('base64url');
      
      // Build redirect URI (proxy trust is enabled, so req.protocol will be 'https' in production)
      const host = req.get('host');
      const protocol = req.protocol;
      const redirectUri = `${protocol}://${host}/api/oauth/facebook-social/callback`;
      
      console.log('[Facebook Social OAuth] DEBUG - req.protocol:', req.protocol);
      console.log('[Facebook Social OAuth] DEBUG - Host:', host);
      console.log('[Facebook Social OAuth] DEBUG - Final redirect URI:', redirectUri);
      
      req.session.oauthState = state;
      req.session.oauthCodeVerifier = codeVerifier;
      req.session.oauthRedirectUri = redirectUri;
      
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('[Facebook Social OAuth] Session save error:', err);
            reject(err);
          } else {
            console.log('[Facebook Social OAuth] Session saved');
            resolve();
          }
        });
      });
      
      const authUrl = facebookSocialOAuthService.generateAuthUrl(state, codeVerifier, redirectUri);
      console.log('[Facebook Social OAuth] Redirecting to:', authUrl);
      res.redirect(authUrl);
    } catch (error) {
      console.error("Error starting Facebook social OAuth:", error);
      res.status(500).json({ error: "Failed to start OAuth flow" });
    }
  });

  // Facebook Social Media OAuth - Callback
  app.get("/api/oauth/facebook-social/callback", async (req, res) => {
    try {
      const { code, state } = req.query;
      
      console.log('[Facebook Social OAuth Callback] Received:', { 
        hasCode: !!code, 
        hasState: !!state,
        stateMatch: state === req.session.oauthState
      });
      
      if (!code || !state) {
        console.error('[Facebook Social OAuth] Missing parameters');
        return void res.status(400).send("Missing code or state");
      }
      
      if (state !== req.session.oauthState) {
        console.error('[Facebook Social OAuth] State mismatch');
        return void res.status(400).send("Invalid state - session may have expired");
      }
      
      const codeVerifier = req.session.oauthCodeVerifier;
      if (!codeVerifier) {
        return void res.status(400).send("Missing code verifier");
      }
      
      const redirectUri = req.session.oauthRedirectUri;
      console.log('[Facebook Social OAuth] Using redirect URI:', redirectUri);
      console.log('[Facebook Social OAuth] Request host:', req.get('host'));
      console.log('[Facebook Social OAuth] Request protocol:', req.protocol);
      
      // PRODUCTION FIX: Use hardcoded production URL if on production domain
      const finalRedirectUri = req.get('host')?.includes('spartancapital.com.au') 
        ? 'https://vtnamsports.spartancapital.com.au/api/oauth/facebook-social/callback'
        : redirectUri;
      
      console.log('[Facebook Social OAuth] Final redirect URI for token exchange:', finalRedirectUri);
      
      // Exchange code for tokens
      const tokenResponse = await facebookSocialOAuthService.exchangeCodeForTokens(
        code as string,
        codeVerifier,
        finalRedirectUri
      );
      
      console.log('[Facebook Social OAuth] User token received');
      
      // Get user's pages
      const pagesResponse = await fetch(
        `https://graph.facebook.com/v22.0/me/accounts?access_token=${tokenResponse.access_token}`
      );
      
      if (!pagesResponse.ok) {
        throw new Error('Failed to fetch Facebook pages');
      }
      
      const pagesData = await pagesResponse.json() as FbPagesData;
      
      if (!pagesData.data || pagesData.data.length === 0) {
        return void res.send(`
          <html>
          <body>
            <h2>No Facebook Pages Found</h2>
            <p>You don't have any Facebook Pages that you manage.</p>
            <p>Please create a Facebook Page first, then try connecting again.</p>
            <a href="/admin?tab=social">Return to Admin Dashboard</a>
          </body>
          </html>
        `);
      }
      
      // Store the first page's ID and access token
      const firstPage = pagesData.data[0];
      
      console.log('[Facebook Social OAuth] Page found:', firstPage.name);
      
      console.log('[Facebook Social OAuth] Saving to settings table...');
      await storage.setSetting('facebook_page_id', firstPage.id);
      await storage.setSetting('facebook_page_access_token', firstPage.access_token);
      console.log('[Facebook Social OAuth] Settings saved');
      
      // Also save to oauth_connections table for status checking
      console.log('[Facebook Social OAuth] Checking for existing connection...');
      const existingConnection = await storage.getOAuthConnectionByProvider('facebook-social');
      console.log('[Facebook Social OAuth] Existing connection:', existingConnection ? 'FOUND' : 'NOT FOUND');
      
      if (existingConnection) {
        console.log('[Facebook Social OAuth] Updating existing connection:', existingConnection.id);
        await storage.updateOAuthConnection(existingConnection.id, {
          accountId: firstPage.id,
          accessTokenEncrypted: encryptToken(firstPage.access_token),
          expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
        });
        console.log('[Facebook Social OAuth] Connection updated successfully');
      } else {
        console.log('[Facebook Social OAuth] Creating new connection...');
        const newConnection = await storage.createOAuthConnection({
          provider: 'facebook-social',
          scope: 'public_profile,pages_show_list,pages_read_engagement,pages_manage_posts',
          accountId: firstPage.id,
          accessTokenEncrypted: encryptToken(firstPage.access_token),
          expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
        });
        console.log('[Facebook Social OAuth] Connection created:', newConnection.id);
      }
      
      // Verify the connection was saved
      const verifyConnection = await storage.getOAuthConnectionByProvider('facebook-social');
      console.log('[Facebook Social OAuth] Verification - connection exists:', !!verifyConnection);
      
      console.log('[Facebook Social OAuth] All credentials stored successfully');
      
      // Clear session OAuth data
      delete req.session.oauthState;
      delete req.session.oauthCodeVerifier;
      delete req.session.oauthRedirectUri;
      
      res.redirect('/admin?oauth=success&provider=facebook-social&tab=social');
    } catch (error: any) {
      console.error("❌ FACEBOOK OAUTH FAILED ❌");
      console.error("Error message:", error?.message);
      console.error("Error stack:", error?.stack);
      console.error("Error details:", JSON.stringify(error, null, 2));
      res.send(`
        <html>
        <body>
          <h2>Facebook Connection Failed</h2>
          <p><strong>Error:</strong> ${error?.message || 'Unknown error'}</p>
          <pre>${error?.stack || ''}</pre>
          <a href="/admin?tab=social">Return to Admin</a>
        </body>
        </html>
      `);
    }
  });

  // LinkedIn OAuth - Start flow
  app.get("/api/oauth/linkedin/start", requireAuth, async (req, res) => {
    try {
      console.log('[LinkedIn OAuth] Starting OAuth flow');
      const state = crypto.randomBytes(32).toString('hex');
      const codeVerifier = crypto.randomBytes(32).toString('base64url');
      
      // Build redirect URI from the incoming request to ensure session cookie works
      // (proxy trust is enabled, so req.protocol will be 'https' in production)
      const host = req.get('host');
      const protocol = req.protocol;
      const redirectUri = `${protocol}://${host}/api/oauth/linkedin/callback`;
      
      console.log('[LinkedIn OAuth] DEBUG - req.protocol:', req.protocol);
      console.log('[LinkedIn OAuth] DEBUG - Host:', host);
      console.log('[LinkedIn OAuth] DEBUG - Forced protocol:', protocol);
      console.log('[LinkedIn OAuth] DEBUG - Final redirect URI:', redirectUri);
      
      // Store state, verifier, and redirect URI in session
      req.session.oauthState = state;
      req.session.oauthCodeVerifier = codeVerifier;
      req.session.oauthRedirectUri = redirectUri;
      
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('[LinkedIn OAuth] Session save error:', err);
            reject(err);
          } else {
            console.log('[LinkedIn OAuth] Session saved successfully');
            resolve();
          }
        });
      });
      
      const authUrl = linkedInOAuthService.generateAuthUrl(state, codeVerifier, redirectUri);
      console.log('[LinkedIn OAuth] Redirecting to:', authUrl);
      res.redirect(authUrl);
    } catch (error) {
      console.error("Error starting LinkedIn OAuth:", error);
      res.status(500).json({ error: "Failed to start OAuth flow" });
    }
  });

  // LinkedIn OAuth - Callback
  app.get("/api/oauth/linkedin/callback", async (req, res) => {
    try {
      const { code, state } = req.query;
      
      console.log('[LinkedIn OAuth Callback] Received:', { 
        hasCode: !!code, 
        hasState: !!state,
        receivedState: state,
        sessionState: req.session.oauthState,
        stateMatch: state === req.session.oauthState,
        sessionId: req.sessionID
      });
      
      if (!code || !state) {
        console.error('[LinkedIn OAuth] Missing parameters:', { code: !!code, state: !!state });
        return void res.status(400).send("Missing code or state");
      }
      
      // Verify state
      if (state !== req.session.oauthState) {
        console.error('[LinkedIn OAuth] State mismatch:', { 
          received: state, 
          expected: req.session.oauthState,
          sessionId: req.sessionID
        });
        return void res.status(400).send("Invalid state - session may have expired. Please try connecting again.");
      }
      
      const codeVerifier = req.session.oauthCodeVerifier;
      if (!codeVerifier) {
        return void res.status(400).send("Missing code verifier");
      }
      
      // Get the redirect URI from session (must match the one used in authorization)
      const redirectUri = req.session.oauthRedirectUri;
      console.log('[LinkedIn OAuth] Using redirect URI from session:', redirectUri);
      
      // Exchange code for tokens
      const tokenResponse = await linkedInOAuthService.exchangeCodeForTokens(
        code as string,
        codeVerifier,
        redirectUri
      );
      
      // Store tokens in app settings for LinkedIn (simpler approach)
      const expiresAt = Date.now() + (tokenResponse.expires_in * 1000);
      await storage.setSetting('linkedin_access_token', tokenResponse.access_token);
      if (tokenResponse.refresh_token) {
        await storage.setSetting('linkedin_refresh_token', tokenResponse.refresh_token);
      }
      await storage.setSetting('linkedin_token_expires_at', expiresAt.toString());
      
      console.log('[LinkedIn OAuth] Tokens stored successfully');
      
      // Clear session OAuth data
      delete req.session.oauthState;
      delete req.session.oauthCodeVerifier;
      
      // Redirect to admin with success
      res.redirect('/admin?oauth=success&provider=linkedin');
    } catch (error) {
      console.error("Error in LinkedIn OAuth callback:", error);
      res.redirect('/admin?oauth=error&provider=linkedin');
    }
  });

  // LinkedIn Social Media OAuth - Start flow  
  app.get("/api/oauth/linkedin-social/start", requireAuth, async (req, res) => {
    try {
      console.log('[LinkedIn Social OAuth] Starting OAuth flow for social posting');
      const state = crypto.randomBytes(32).toString('hex');
      const codeVerifier = crypto.randomBytes(32).toString('base64url');
      
      // Build redirect URI (proxy trust is enabled, so req.protocol will be 'https' in production)
      const host = req.get('host');
      const protocol = req.protocol;
      const redirectUri = `${protocol}://${host}/api/oauth/linkedin-social/callback`;
      
      console.log('[LinkedIn Social OAuth] DEBUG - req.protocol:', req.protocol);
      console.log('[LinkedIn Social OAuth] DEBUG - Host:', host);
      console.log('[LinkedIn Social OAuth] DEBUG - Forced protocol:', protocol);
      console.log('[LinkedIn Social OAuth] DEBUG - Final redirect URI:', redirectUri);
      
      req.session.oauthState = state;
      req.session.oauthCodeVerifier = codeVerifier;
      req.session.oauthRedirectUri = redirectUri;
      
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('[LinkedIn Social OAuth] Session save error:', err);
            reject(err);
          } else {
            console.log('[LinkedIn Social OAuth] Session saved');
            resolve();
          }
        });
      });
      
      const authUrl = linkedInSocialOAuthService.generateAuthUrl(state, codeVerifier, redirectUri);
      console.log('[LinkedIn Social OAuth] Redirecting to:', authUrl);
      res.redirect(authUrl);
    } catch (error) {
      console.error("Error starting LinkedIn social OAuth:", error);
      res.status(500).json({ error: "Failed to start OAuth flow" });
    }
  });

  // LinkedIn Social Media OAuth - Callback
  app.get("/api/oauth/linkedin-social/callback", async (req, res) => {
    try {
      const { code, state } = req.query;
      
      console.log('[LinkedIn Social OAuth Callback] Received:', { 
        hasCode: !!code, 
        hasState: !!state,
        stateMatch: state === req.session.oauthState
      });
      
      if (!code || !state) {
        console.error('[LinkedIn Social OAuth] Missing parameters');
        return void res.status(400).send("Missing code or state");
      }
      
      if (state !== req.session.oauthState) {
        console.error('[LinkedIn Social OAuth] State mismatch');
        return void res.status(400).send("Invalid state - session may have expired");
      }
      
      const codeVerifier = req.session.oauthCodeVerifier;
      if (!codeVerifier) {
        return void res.status(400).send("Missing code verifier");
      }
      
      const redirectUri = req.session.oauthRedirectUri;
      console.log('[LinkedIn Social OAuth] Using redirect URI:', redirectUri);
      
      // Exchange code for tokens
      const tokenResponse = await linkedInSocialOAuthService.exchangeCodeForTokens(
        code as string,
        codeVerifier,
        redirectUri
      );
      
      console.log('[LinkedIn Social OAuth] Token received');
      
      // Get user profile to retrieve person URN
      const profileResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
        headers: {
          'Authorization': `Bearer ${tokenResponse.access_token}`,
        },
      });
      
      console.log('[LinkedIn Social OAuth] Profile response status:', profileResponse.status);
      
      if (!profileResponse.ok) {
        const errorText = await profileResponse.text();
        console.error('[LinkedIn Social OAuth] Profile fetch failed:', errorText);
        throw new Error(`Failed to fetch LinkedIn profile: ${profileResponse.status} - ${errorText}`);
      }
      
      const profile = await profileResponse.json() as LinkedInOidcProfile;
      console.log('[LinkedIn Social OAuth] Profile received:', { sub: profile.sub, name: profile.name });
      
      // Use 'sub' field which contains the person ID
      const personUrn = `urn:li:person:${profile.sub}`;
      
      console.log('[LinkedIn Social OAuth] Person URN:', personUrn);
      
      // Store in oauth_connections table (NOT app_settings)
      const expiresAt = new Date(Date.now() + tokenResponse.expires_in * 1000);
      
      console.log('[LinkedIn Social OAuth] Checking for existing connection...');
      const existingConnection = await storage.getOAuthConnectionByProvider('linkedin-social');
      console.log('[LinkedIn Social OAuth] Existing connection:', existingConnection ? 'FOUND' : 'NOT FOUND');
      
      if (existingConnection) {
        console.log('[LinkedIn Social OAuth] Updating existing connection:', existingConnection.id);
        await storage.updateOAuthConnection(existingConnection.id, {
          accessTokenEncrypted: encryptToken(tokenResponse.access_token),
          refreshTokenEncrypted: tokenResponse.refresh_token ? encryptToken(tokenResponse.refresh_token) : null,
          expiresAt,
          accountId: personUrn,
        });
        console.log('[LinkedIn Social OAuth] Connection updated successfully');
      } else {
        console.log('[LinkedIn Social OAuth] Creating new connection...');
        const newConnection = await storage.createOAuthConnection({
          provider: 'linkedin-social',
          scope: 'openid,profile,w_member_social',
          accessTokenEncrypted: encryptToken(tokenResponse.access_token),
          refreshTokenEncrypted: tokenResponse.refresh_token ? encryptToken(tokenResponse.refresh_token) : null,
          expiresAt,
          accountId: personUrn,
        });
        console.log('[LinkedIn Social OAuth] Connection created:', newConnection.id);
      }
      
      // Verify the connection was saved
      const verifyConnection = await storage.getOAuthConnectionByProvider('linkedin-social');
      console.log('[LinkedIn Social OAuth] Verification - connection exists:', !!verifyConnection);
      
      console.log('[LinkedIn Social OAuth] Connection stored in oauth_connections table');
      
      // Clear session OAuth data
      delete req.session.oauthState;
      delete req.session.oauthCodeVerifier;
      delete req.session.oauthRedirectUri;
      
      res.redirect('/admin?oauth=success&provider=linkedin-social&tab=social');
    } catch (error: any) {
      console.error("❌ LINKEDIN OAUTH FAILED ❌");
      console.error("Error message:", error?.message);
      console.error("Error stack:", error?.stack);
      console.error("Error details:", JSON.stringify(error, null, 2));
      res.send(`
        <html>
        <body>
          <h2>LinkedIn Connection Failed</h2>
          <p><strong>Error:</strong> ${error?.message || 'Unknown error'}</p>
          <pre>${error?.stack || ''}</pre>
          <a href="/admin?tab=social">Return to Admin</a>
        </body>
        </html>
      `);
    }
  });

  // Get OAuth diagnostics (comprehensive setup check)
  app.get("/api/oauth/diagnostics", requireAuth, async (req, res) => {
    try {
      const { runOAuthDiagnostics } = await import('../oauth-diagnostics');
      const diagnostics = await runOAuthDiagnostics();
      
      // Add additional database connection info
      const allConnections = await storage.getAllOAuthConnections();
      const platformStatus = await socialMediaService.getPlatformStatus();
      
      const extendedDiagnostics = {
        ...diagnostics,
        databaseConnections: allConnections.map(conn => ({
          provider: conn.provider,
          accountId: conn.accountId,
          hasAccessToken: !!conn.accessTokenEncrypted,
          hasRefreshToken: !!conn.refreshTokenEncrypted,
          expiresAt: conn.expiresAt,
          createdAt: conn.createdAt,
        })),
        platformStatus,
      };
      
      res.json(extendedDiagnostics);
    } catch (error: any) {
      console.error("Error running OAuth diagnostics:", error);
      res.status(500).json({ error: "Failed to run OAuth diagnostics", details: error?.message || String(error) });
    }
  });

  // Debug endpoint - Shows production state
  app.get("/api/oauth/debug", requireAuth, async (req, res) => {
    try {
      const allConnections = await storage.getAllOAuthConnections();
      const platformStatus = await socialMediaService.getPlatformStatus();
      
      // Get settings for Facebook/LinkedIn
      const facebookPageId = await storage.getSetting('facebook_page_id');
      const facebookPageToken = await storage.getSetting('facebook_page_access_token');
      const linkedinAccessToken = await storage.getSetting('linkedin_social_access_token');
      const linkedinPersonUrn = await storage.getSetting('linkedin_person_urn');
      
      res.json({
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'unknown',
        host: req.get('host'),
        
        // Database connections (oauth_connections table)
        databaseConnections: allConnections.map(conn => ({
          provider: conn.provider,
          accountId: conn.accountId,
          hasAccessToken: !!conn.accessTokenEncrypted,
          accessTokenLength: conn.accessTokenEncrypted?.length || 0,
          hasRefreshToken: !!conn.refreshTokenEncrypted,
          expiresAt: conn.expiresAt,
          createdAt: conn.createdAt,
          updatedAt: conn.updatedAt,
        })),
        
        // Platform status (what getPlatformStatus returns)
        platformStatus,
        
        // Settings table (legacy storage)
        legacySettings: {
          facebook: {
            hasPageId: !!facebookPageId,
            hasPageToken: !!facebookPageToken,
            pageTokenLength: facebookPageToken?.length || 0,
          },
          linkedin: {
            hasAccessToken: !!linkedinAccessToken,
            hasPersonUrn: !!linkedinPersonUrn,
            accessTokenLength: linkedinAccessToken?.length || 0,
          },
        },
        
        // Environment secrets check
        secrets: {
          facebookAppId: !!process.env.FACEBOOK_APP_ID,
          facebookAppSecret: !!process.env.FACEBOOK_APP_SECRET,
          linkedinClientId: !!process.env.LINKEDIN_CLIENT_ID,
          linkedinClientSecret: !!process.env.LINKEDIN_CLIENT_SECRET,
        },
      });
    } catch (error: any) {
      console.error('[OAuth Debug] Error:', error);
      res.status(500).json({ 
        error: 'Failed to get debug info', 
        details: error?.message || String(error),
        stack: error?.stack,
      });
    }
  });

  // Get OAuth configuration info (redirect URIs)
  app.get("/api/oauth/config", requireAuth, async (req, res) => {
    try {
      // Dynamically import to get the service configs
      const { googleOAuthService, facebookOAuthService, linkedInOAuthService } = await import('../oauth-service');
      
      // Build redirect URIs from the current request (matches actual OAuth flow behavior)
      const protocol = req.protocol;
      const host = req.get('host');
      
      res.json({
        google: {
          redirectUri: process.env.GOOGLE_REDIRECT_URI || `${protocol}://${host}/api/oauth/google/callback`,
          clientIdConfigured: !!(googleOAuthService as any).config.clientId,
          clientSecretConfigured: !!(googleOAuthService as any).config.clientSecret,
        },
        facebook: {
          redirectUri: process.env.FACEBOOK_REDIRECT_URI || `${protocol}://${host}/api/oauth/facebook/callback`,
          clientIdConfigured: !!(facebookOAuthService as any).config.clientId,
          clientSecretConfigured: !!(facebookOAuthService as any).config.clientSecret,
        },
        linkedin: {
          redirectUri: process.env.LINKEDIN_REDIRECT_URI || `${protocol}://${host}/api/oauth/linkedin/callback`,
          clientIdConfigured: !!(linkedInOAuthService as any).config.clientId,
          clientSecretConfigured: !!(linkedInOAuthService as any).config.clientSecret,
        }
      });
    } catch (error) {
      console.error("Error getting OAuth config:", error);
      res.status(500).json({ error: "Failed to get OAuth config" });
    }
  });

  // Get OAuth connection status (detailed) - ACTUALLY VERIFIES TOKENS WORK
  app.get("/api/oauth/status", requireAuth, async (req, res) => {
    try {
      const { googleOAuthService, facebookOAuthService, linkedInOAuthService } = await import('../oauth-service');
      
      // Verify Google OAuth - actually test if token works
      let googleStatus = {
        connected: false,
        accountId: null as string | null,
        expiresAt: null as Date | null,
        hasRefreshToken: false,
        needsReconnection: false
      };
      
      try {
        const googleConnection = await storage.getOAuthConnectionByProvider('google');
        if (googleConnection) {
          // Try to get a valid token - this will decrypt and refresh if needed
          const googleToken = await googleOAuthService.getValidAccessToken();
          if (googleToken) {
            googleStatus = {
              connected: true,
              accountId: googleConnection.accountId,
              expiresAt: googleConnection.expiresAt,
              hasRefreshToken: !!googleConnection.refreshTokenEncrypted,
              needsReconnection: false
            };
          } else {
            // Token exists but can't be validated - needs reconnection
            googleStatus.needsReconnection = true;
          }
        }
      } catch (error) {
        console.error('[OAuth Status] Google token validation failed:', error);
        googleStatus.needsReconnection = true;
      }
      
      // Verify Facebook OAuth - actually test if token works
      let facebookStatus = {
        connected: false,
        accountId: null as string | null,
        expiresAt: null as Date | null,
        hasRefreshToken: false,
        needsReconnection: false
      };
      
      try {
        const facebookConnection = await storage.getOAuthConnectionByProvider('facebook');
        if (facebookConnection) {
          // Try to get a valid token
          const facebookToken = await facebookOAuthService.getValidAccessToken();
          if (facebookToken) {
            facebookStatus = {
              connected: true,
              accountId: facebookConnection.accountId,
              expiresAt: facebookConnection.expiresAt,
              hasRefreshToken: !!facebookConnection.refreshTokenEncrypted,
              needsReconnection: false
            };
          } else {
            facebookStatus.needsReconnection = true;
          }
        }
      } catch (error) {
        console.error('[OAuth Status] Facebook token validation failed:', error);
        facebookStatus.needsReconnection = true;
      }
      
      // LinkedIn Ads - verify token
      let linkedInStatus = {
        connected: false,
        needsReconnection: false
      };
      
      try {
        const linkedInConnection = await storage.getOAuthConnectionByProvider('linkedin');
        if (linkedInConnection) {
          const linkedInToken = await linkedInOAuthService.getValidAccessToken();
          if (linkedInToken) {
            linkedInStatus.connected = true;
          } else {
            linkedInStatus.needsReconnection = true;
          }
        }
      } catch (error) {
        console.error('[OAuth Status] LinkedIn Ads token validation failed:', error);
        linkedInStatus.needsReconnection = true;
      }
      
      // Gmail - check connection
      let gmailStatus = { connected: false, email: null as string | null };
      try {
        const gmailConnection = await storage.getOAuthConnectionByProvider('gmail');
        if (gmailConnection) {
          const gmailToken = await gmailOAuthService.getValidAccessToken();
          if (gmailToken) {
            gmailStatus = { connected: true, email: gmailConnection.accountId };
          }
        }
      } catch (error) {
        console.error('[OAuth Status] Gmail token validation failed:', error);
      }

      const status = {
        google: googleStatus,
        facebook: facebookStatus,
        linkedin: linkedInStatus,
        gmail: gmailStatus,
      };
      
      res.json(status);
    } catch (error) {
      console.error("Error getting OAuth status:", error);
      res.status(500).json({ error: "Failed to get OAuth status" });
    }
  });

  // Test Google OAuth connection
  app.post("/api/oauth/google/test", requireAuth, async (req, res) => {
    try {
      const { googleOAuthService } = await import('../oauth-service');
      
      // Check if we have a connection
      const connection = await storage.getOAuthConnectionByProvider('google');
      if (!connection) {
        return void res.json({ 
          success: false, 
          error: 'Not connected to Google. Please connect first.',
          needsConnection: true 
        });
      }
      
      // Try to get a valid access token (will refresh if expired)
      const accessToken = await googleOAuthService.getValidAccessToken();
      if (!accessToken) {
        return void res.json({ 
          success: false, 
          error: 'Failed to get valid access token',
          needsReconnection: true 
        });
      }
      
      // Test Google Analytics Data API
      const gaPropertyId = process.env.GA4_PROPERTY_ID;
      let gaTest = { success: false, message: '' };
      
      if (gaPropertyId) {
        try {
          const gaResponse = await fetch(
            `https://analyticsdata.googleapis.com/v1beta/properties/${gaPropertyId}:runReport`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
                metrics: [{ name: 'activeUsers' }],
              }),
            }
          );
          
          if (gaResponse.ok) {
            gaTest = { success: true, message: 'Google Analytics 4 API working' };
          } else {
            const errorText = await gaResponse.text();
            let errorDetail = errorText;
            try {
              const errorJson = JSON.parse(errorText);
              errorDetail = errorJson.error?.message || errorText;
            } catch (e) {
              // Keep original error text
            }
            console.error('[Google Test] GA4 API error:', gaResponse.status, errorDetail);
            gaTest = { success: false, message: `GA4 API error (${gaResponse.status}): ${errorDetail.substring(0, 300)}` };
          }
        } catch (error: any) {
          gaTest = { success: false, message: `GA4 API error: ${error.message}` };
        }
      } else {
        gaTest = { success: false, message: 'GA4_PROPERTY_ID not configured' };
      }
      
      // Test Google Ads API
      const adsCustomerIdRaw = process.env.GOOGLE_ADS_CUSTOMER_ID;
      const adsDeveloperToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
      let adsTest = { success: false, message: '' };
      
      if (adsCustomerIdRaw && adsDeveloperToken) {
        try {
          // Remove dashes and trim whitespace from customer ID (Google Ads API requires format: 1234567890, not 123-456-7890)
          const adsCustomerId = adsCustomerIdRaw.trim().replace(/-/g, '');
          
          // For Manager Accounts: Use manager account ID in login-customer-id header
          const managerCustomerIdRaw = process.env.GOOGLE_ADS_MANAGER_CUSTOMER_ID;
          const loginCustomerId = managerCustomerIdRaw 
            ? managerCustomerIdRaw.trim().replace(/-/g, '') 
            : adsCustomerId;
          
          console.log('[Google Test] Ads API Request:', {
            customerId: adsCustomerId,
            loginCustomerId,
            url: `https://googleads.googleapis.com/v20/customers/${adsCustomerId}/googleAds:search`
          });
          
          const adsResponse = await fetch(
            `https://googleads.googleapis.com/v20/customers/${adsCustomerId}/googleAds:search`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${accessToken}`,
                'developer-token': adsDeveloperToken,
                'login-customer-id': loginCustomerId,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                query: 'SELECT campaign.id, campaign.name FROM campaign LIMIT 1',
              }),
            }
          );
          
          if (adsResponse.ok) {
            adsTest = { success: true, message: 'Google Ads API working' };
          } else {
            const errorText = await adsResponse.text();
            let errorDetail = errorText;
            try {
              const errorJson = JSON.parse(errorText);
              errorDetail = errorJson.error?.message || errorText;
            } catch (e) {
              // Keep original error text
            }
            console.error('[Google Test] Ads API error:', adsResponse.status, errorDetail);
            adsTest = { success: false, message: `Ads API error (${adsResponse.status}): ${errorDetail.substring(0, 300)}` };
          }
        } catch (error: any) {
          adsTest = { success: false, message: `Ads API error: ${error.message}` };
        }
      } else {
        adsTest = { success: false, message: 'Google Ads credentials not configured' };
      }
      
      res.json({
        success: gaTest.success || adsTest.success,
        googleAnalytics: gaTest,
        googleAds: adsTest,
        tokenValid: true,
      });
    } catch (error: any) {
      console.error("Error testing Google connection:", error);
      res.json({ 
        success: false, 
        error: error.message,
        tokenValid: false 
      });
    }
  });

  // Disconnect OAuth
  app.delete("/api/oauth/:provider", requireAuth, async (req, res) => {
    try {
      const { provider } = req.params;
      console.log(`[OAuth Disconnect] Attempting to disconnect provider: ${provider}`);
      
      const connection = await storage.getOAuthConnectionByProvider(provider);
      
      if (connection) {
        console.log(`[OAuth Disconnect] Found connection for ${provider}, deleting...`);
        await storage.deleteOAuthConnection(connection.id);
        console.log(`[OAuth Disconnect] Successfully deleted connection ${connection.id}`);
      } else {
        console.log(`[OAuth Disconnect] No connection found for ${provider}`);
      }
      
      res.json({ success: true, message: `Disconnected ${provider}` });
    } catch (error: any) {
      console.error("Error disconnecting OAuth:", error);
      res.status(500).json({ error: error.message || "Failed to disconnect OAuth" });
    }
  });
  
  // Force disconnect all OAuth connections (emergency fix)
  app.post("/api/oauth/force-disconnect-all", requireAuth, async (req, res) => {
    try {
      console.log('[OAuth] Force disconnecting all OAuth connections...');
      const connections = await storage.getAllOAuthConnections();
      console.log(`[OAuth] Found ${connections.length} connections to delete`);
      
      for (const conn of connections) {
        console.log(`[OAuth] Deleting connection: ${conn.provider} (ID: ${conn.id})`);
        await storage.deleteOAuthConnection(conn.id);
      }
      
      res.json({ 
        success: true, 
        message: `Disconnected ${connections.length} OAuth connection(s)`,
        deletedCount: connections.length
      });
    } catch (error: any) {
      console.error("Error force disconnecting OAuth:", error);
      res.status(500).json({ error: error.message || "Failed to force disconnect" });
    }
  });
  
  // Diagnostic endpoint for Google OAuth configuration
  app.get("/api/debug/google-config", requireAuth, async (req, res) => {
    try {
      const clientId = process.env.GOOGLE_CLIENT_ID || '';
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
      const adsCustomerId = process.env.GOOGLE_ADS_CUSTOMER_ID || '';
      const adsManagerCustomerId = process.env.GOOGLE_ADS_MANAGER_CUSTOMER_ID || '';
      const adsDeveloperToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN || '';
      
      const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Google OAuth Diagnostics</title>
  <style>
    body { font-family: system-ui; max-width: 900px; margin: 40px auto; padding: 20px; }
    .success { color: #22c55e; }
    .error { color: #ef4444; }
    .warning { color: #f59e0b; }
    .section { background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .code { background: #1e293b; color: #e2e8f0; padding: 12px; border-radius: 4px; font-family: monospace; overflow-x: auto; }
    h1 { color: #0f172a; }
    h2 { color: #334155; margin-top: 30px; }
    button { background: #3b82f6; color: white; padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; margin-right: 10px; }
    button:hover { background: #2563eb; }
    button.disconnect { background: #ef4444; }
    button.disconnect:hover { background: #dc2626; }
    .status { display: inline-block; padding: 4px 12px; border-radius: 4px; font-weight: 600; margin-left: 10px; }
    .status-ok { background: #dcfce7; color: #166534; }
    .status-missing { background: #fee2e2; color: #991b1b; }
    .status-optional { background: #fef3c7; color: #92400e; }
    ul { line-height: 1.8; }
    a { color: #3b82f6; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <h1>🔍 Google OAuth & Ads API Diagnostics</h1>
  
  <div class="section">
    <h2>Configuration Status</h2>
    <p><strong>Client ID:</strong> ${clientId ? clientId.substring(0, 20) + '...' : '❌ Missing'} ${clientId ? '<span class="status status-ok">✅ Configured</span>' : '<span class="status status-missing">❌ Missing</span>'}</p>
    <p><strong>Client Secret:</strong> ${clientSecret ? '••••••••' : '❌ Missing'} ${clientSecret ? '<span class="status status-ok">✅ Configured</span>' : '<span class="status status-missing">❌ Missing</span>'}</p>
    <p><strong>Ads Customer ID (Ad Account):</strong> ${adsCustomerId || '❌ Missing'} ${adsCustomerId ? '<span class="status status-ok">✅ Configured</span>' : '<span class="status status-missing">❌ Missing</span>'}</p>
    <p><strong>Ads Manager Customer ID (MCC):</strong> ${adsManagerCustomerId || 'Not Set (Optional)'} ${adsManagerCustomerId ? '<span class="status status-ok">✅ Configured</span>' : '<span class="status status-optional">⚠️ Optional</span>'}</p>
    <p><strong>Ads Developer Token:</strong> ${adsDeveloperToken ? '••••••••' : '❌ Missing'} ${adsDeveloperToken ? '<span class="status status-ok">✅ Configured</span>' : '<span class="status status-missing">❌ Missing</span>'}</p>
  </div>
  
  <div class="section">
    <h2>⚠️ Manager Account (MCC) Setup</h2>
    <p class="warning"><strong>If you have a Google Ads Manager Account, read this carefully:</strong></p>
    <ol>
      <li><strong>GOOGLE_ADS_CUSTOMER_ID</strong> = Your <strong>actual ad account ID</strong> (the sub-account you want to query)</li>
      <li><strong>GOOGLE_ADS_MANAGER_CUSTOMER_ID</strong> = Your <strong>manager account ID</strong> (where the developer token lives) - <strong>OPTIONAL</strong></li>
      <li><strong>GOOGLE_ADS_DEVELOPER_TOKEN</strong> = From the manager account's API Center</li>
    </ol>
    <p><strong>How to find these:</strong></p>
    <ol>
      <li>Go to <a href="https://ads.google.com" target="_blank">https://ads.google.com</a></li>
      <li>Click the account switcher (top left)</li>
      <li>Find your <strong>Manager Account</strong> → Note its Customer ID (e.g., 123-456-7890)</li>
      <li>Find your <strong>Ad Account</strong> (usually under the manager) → Note its Customer ID (e.g., 987-654-3210)</li>
      <li>Remove dashes from both IDs</li>
      <li>Set GOOGLE_ADS_CUSTOMER_ID = ad account ID (9876543210)</li>
      <li>Set GOOGLE_ADS_MANAGER_CUSTOMER_ID = manager account ID (1234567890) - <strong>OPTIONAL</strong></li>
    </ol>
    <p class="warning">⚠️ <strong>Note:</strong> If you're NOT using a Manager Account, leave GOOGLE_ADS_MANAGER_CUSTOMER_ID empty and just set GOOGLE_ADS_CUSTOMER_ID to your ad account ID.</p>
  </div>
  
  <div class="section">
    <h2>⚠️ Common Google Ads API Errors</h2>
    
    <h3>Error: "Request had insufficient authentication scopes"</h3>
    <p class="warning">This means the APIs are not enabled in Google Cloud Console.</p>
    <p><strong>Fix:</strong></p>
    <ol>
      <li>Go to <a href="https://console.cloud.google.com/apis/library" target="_blank">Google Cloud Console → APIs & Services → Library</a></li>
      <li>Search for and enable these APIs:
        <ul>
          <li>✅ <strong>Google Analytics Data API</strong></li>
          <li>✅ <strong>Google Ads API</strong></li>
        </ul>
      </li>
      <li>Wait 1-2 minutes for propagation</li>
      <li>Reconnect your Google account</li>
    </ol>
    
    <h3>Error: "invalid_grant" or "redirect_uri_mismatch"</h3>
    <p class="warning">Your OAuth redirect URI is not configured correctly.</p>
    <p><strong>Fix:</strong></p>
    <ol>
      <li>Go to <a href="https://console.cloud.google.com/apis/credentials" target="_blank">Google Cloud Console → Credentials</a></li>
      <li>Click your OAuth 2.0 Client ID</li>
      <li>Under "Authorized redirect URIs", add this exact URL:</li>
    </ol>
    <div class="code">https://vtnamsports.spartancapital.com.au/api/oauth/google/callback</div>
    <p style="margin-top: 10px;">⚠️ <strong>Important:</strong> The URL must be HTTPS and match exactly (no trailing slash)</p>
    
    <h3>Error: "Customer ID not found" or "Invalid customer ID"</h3>
    <p class="warning">Your Google Ads Customer ID is wrong or formatted incorrectly.</p>
    <p><strong>Fix:</strong></p>
    <ol>
      <li>Go to <a href="https://ads.google.com" target="_blank">Google Ads</a></li>
      <li>Look at the top right - you'll see a number like "123-456-7890"</li>
      <li>Remove the dashes: <code>1234567890</code></li>
      <li>Update your <code>GOOGLE_ADS_CUSTOMER_ID</code> secret to just the numbers (no dashes)</li>
    </ol>
    
    <h3>Error: "Developer token is invalid"</h3>
    <p class="warning">Your developer token is wrong or your account doesn't have API access.</p>
    <p><strong>Fix:</strong></p>
    <ol>
      <li>Go to <a href="https://ads.google.com/aw/apicenter" target="_blank">Google Ads API Center</a></li>
      <li>Copy your <strong>Developer Token</strong></li>
      <li>Update your <code>GOOGLE_ADS_DEVELOPER_TOKEN</code> secret</li>
      <li>Note: New tokens start in "test" mode - you'll need to apply for production access</li>
    </ol>
  </div>
  
  <div class="section">
    <h2>Quick Actions</h2>
    <button class="disconnect" onclick="disconnectGoogle()">🔴 Disconnect Google</button>
    <button onclick="window.location.href='/admin?tab=analytics'">Go to Analytics Tab</button>
    <button onclick="window.open('https://console.cloud.google.com/apis/library', '_blank')">Open API Library</button>
  </div>
  
  <div class="section">
    <h2>📋 Step-by-Step Setup</h2>
    <h3>Step 1: Enable APIs in Google Cloud</h3>
    <ol>
      <li>Open <a href="https://console.cloud.google.com/apis/library" target="_blank">Google Cloud Console → API Library</a></li>
      <li>Search for "Google Analytics Data API" and click <strong>Enable</strong></li>
      <li>Search for "Google Ads API" and click <strong>Enable</strong></li>
      <li>Wait 1-2 minutes</li>
    </ol>
    
    <h3>Step 2: Configure OAuth Redirect URI</h3>
    <ol>
      <li>Go to <a href="https://console.cloud.google.com/apis/credentials" target="_blank">Credentials</a></li>
      <li>Click your OAuth 2.0 Client ID (or create one if missing)</li>
      <li>Add this exact redirect URI:</li>
    </ol>
    <div class="code">https://vtnamsports.spartancapital.com.au/api/oauth/google/callback</div>
    
    <h3>Step 3: Get Google Ads Credentials</h3>
    <ol>
      <li>Go to <a href="https://ads.google.com" target="_blank">Google Ads</a></li>
      <li>Note your Customer ID (top right, format: 123-456-7890)</li>
      <li>Remove dashes → <code>1234567890</code></li>
      <li>Go to <a href="https://ads.google.com/aw/apicenter" target="_blank">API Center</a></li>
      <li>Copy your Developer Token</li>
      <li>Update these Replit secrets:
        <ul>
          <li><code>GOOGLE_ADS_CUSTOMER_ID</code> = 1234567890 (no dashes)</li>
          <li><code>GOOGLE_ADS_DEVELOPER_TOKEN</code> = your token</li>
        </ul>
      </li>
    </ol>
    
    <h3>Step 4: Reconnect</h3>
    <ol>
      <li>Click "Disconnect Google" above (if already connected)</li>
      <li>Go to Admin → Analytics tab</li>
      <li>Click "Connect to Google"</li>
      <li>Grant all permissions when asked</li>
    </ol>
  </div>
  
  <script>
    async function disconnectGoogle() {
      if (confirm('Disconnect Google? You can reconnect anytime.')) {
        try {
          const response = await fetch('/api/oauth/google', {
            method: 'DELETE',
            credentials: 'include'
          });
          if (response.ok) {
            alert('✅ Disconnected from Google! Redirecting to Analytics...');
            window.location.href = '/admin?tab=analytics';
          } else {
            alert('❌ Failed to disconnect');
          }
        } catch (error) {
          alert('❌ Error: ' + error.message);
        }
      }
    }
  </script>
</body>
</html>
      `;
      
      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (error: any) {
      console.error("Error checking Google config:", error);
      res.status(500).json({ error: error.message });
    }
  });
  
  // Diagnostic endpoint for Facebook OAuth configuration
  app.get("/api/debug/facebook-config", requireAuth, async (req, res) => {
    try {
      const appId = process.env.FACEBOOK_APP_ID || '';
      const appSecret = process.env.FACEBOOK_APP_SECRET || '';
      const adAccountId = process.env.FACEBOOK_AD_ACCOUNT_ID || '';
      
      // Test if the app ID is valid by querying Facebook Graph API
      let appValidation: any = { status: 'not_tested' };
      if (appId) {
        try {
          const graphResponse = await fetch(`https://graph.facebook.com/${appId}?access_token=${appId}|${appSecret}`);
          if (graphResponse.ok) {
            const appData = await graphResponse.json() as FbAppData;
            appValidation = {
              status: 'valid',
              appName: appData.name,
              appCategory: appData.category,
              link: appData.link
            };
          } else {
            const errorData = await graphResponse.json() as FbAppError;
            appValidation = {
              status: 'invalid',
              error: errorData.error?.message || 'Unknown error',
              code: errorData.error?.code
            };
          }
        } catch (error: any) {
          appValidation = {
            status: 'error',
            error: error.message
          };
        }
      }
      
      // Return HTML page instead of JSON
      const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Facebook OAuth Diagnostics</title>
  <style>
    body { font-family: system-ui; max-width: 800px; margin: 40px auto; padding: 20px; }
    .success { color: #22c55e; }
    .error { color: #ef4444; }
    .warning { color: #f59e0b; }
    .section { background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .code { background: #1e293b; color: #e2e8f0; padding: 12px; border-radius: 4px; font-family: monospace; }
    h1 { color: #0f172a; }
    h2 { color: #334155; margin-top: 30px; }
    .status-badge { padding: 4px 12px; border-radius: 4px; font-weight: 600; display: inline-block; }
    .status-valid { background: #dcfce7; color: #166534; }
    .status-invalid { background: #fee2e2; color: #991b1b; }
    button { background: #3b82f6; color: white; padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; }
    button:hover { background: #2563eb; }
    button.disconnect { background: #ef4444; }
    button.disconnect:hover { background: #dc2626; }
  </style>
</head>
<body>
  <h1>🔍 Facebook OAuth Diagnostics</h1>
  
  <div class="section">
    <h2>Configuration Status</h2>
    <p><strong>App ID:</strong> ${appId.substring(0, 4)}...${appId.substring(appId.length - 4)} (${appId.length} characters)</p>
    <p><strong>App Secret:</strong> ${appSecret ? '✅ Configured' : '❌ Missing'}</p>
    <p><strong>Ad Account ID:</strong> ${adAccountId ? adAccountId.substring(0, 4) + '...' : '❌ Missing'}</p>
  </div>
  
  <div class="section">
    <h2>Validation Result</h2>
    ${appValidation.status === 'valid' ? `
      <span class="status-badge status-valid">✅ VALID</span>
      <p class="success">Your Facebook App ID is valid!</p>
      <p><strong>App Name:</strong> ${appValidation.appName}</p>
      <p><strong>Category:</strong> ${appValidation.appCategory}</p>
    ` : appValidation.status === 'invalid' ? `
      <span class="status-badge status-invalid">❌ INVALID</span>
      <p class="error"><strong>Error:</strong> ${appValidation.error}</p>
      <p class="error"><strong>Code:</strong> ${appValidation.code}</p>
      <p class="warning">⚠️ Your Facebook App ID is not valid. This is why you're seeing PLATFORM__INVALID_APP_ID error.</p>
    ` : `
      <p class="warning">Validation not tested</p>
    `}
  </div>
  
  <div class="section">
    <h2>Quick Actions</h2>
    <button class="disconnect" onclick="disconnectFacebook()">🔴 Disconnect Facebook</button>
    <button onclick="window.location.href='/admin?tab=analytics'">Go to Analytics Tab</button>
  </div>
  
  <div class="section">
    <h2>📋 Fix Instructions</h2>
    <ol>
      <li>Go to <a href="https://developers.facebook.com/apps" target="_blank">https://developers.facebook.com/apps</a></li>
      <li>Click your app (it should exist and be in <strong>Live mode</strong>)</li>
      <li>Go to <strong>Settings → Basic</strong></li>
      <li>Copy the <strong>App ID</strong> (should be 15-16 digits)</li>
      <li>Compare it to: <code>${appId.substring(0, 4)}...${appId.substring(appId.length - 4)}</code></li>
      <li>If different, update your <code>FACEBOOK_APP_ID</code> secret in Replit</li>
      <li>In Facebook App: <strong>Facebook Login → Settings</strong></li>
      <li>Add this to <strong>Valid OAuth Redirect URIs:</strong></li>
    </ol>
    <div class="code">https://vtnamsports.spartancapital.com.au/api/oauth/facebook/callback</div>
  </div>
  
  <script>
    async function disconnectFacebook() {
      if (confirm('Disconnect Facebook? You can reconnect anytime.')) {
        try {
          const response = await fetch('/api/oauth/facebook', {
            method: 'DELETE',
            credentials: 'include'
          });
          if (response.ok) {
            alert('✅ Disconnected from Facebook! Redirecting to Analytics...');
            window.location.href = '/admin?tab=analytics';
          } else {
            alert('❌ Failed to disconnect');
          }
        } catch (error) {
          alert('❌ Error: ' + error.message);
        }
      }
    }
  </script>
</body>
</html>
      `;
      
      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (error: any) {
      console.error("Error checking Facebook config:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Diagnostic endpoint for LinkedIn OAuth configuration
  app.get("/api/debug/linkedin-config", requireAuth, async (req, res) => {
    try {
      const clientId = process.env.LINKEDIN_CLIENT_ID || '';
      const clientSecret = process.env.LINKEDIN_CLIENT_SECRET || '';
      const adsAccountId = process.env.LINKEDIN_ADS_ACCOUNT_ID || '';
      
      const html = `
<!DOCTYPE html>
<html>
<head>
  <title>LinkedIn OAuth Diagnostics</title>
  <style>
    body { font-family: system-ui; max-width: 800px; margin: 40px auto; padding: 20px; }
    .success { color: #22c55e; }
    .error { color: #ef4444; }
    .warning { color: #f59e0b; }
    .section { background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .code { background: #1e293b; color: #e2e8f0; padding: 12px; border-radius: 4px; font-family: monospace; overflow-x: auto; }
    h1 { color: #0f172a; }
    h2 { color: #334155; margin-top: 30px; }
    button { background: #0a66c2; color: white; padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; margin-right: 10px; }
    button:hover { background: #004182; }
    button.disconnect { background: #ef4444; }
    button.disconnect:hover { background: #dc2626; }
    .status { display: inline-block; padding: 4px 12px; border-radius: 4px; font-weight: 600; margin-left: 10px; }
    .status-ok { background: #dcfce7; color: #166534; }
    .status-missing { background: #fee2e2; color: #991b1b; }
    ul { line-height: 1.8; }
    a { color: #0a66c2; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <h1>🔍 LinkedIn OAuth & Ads API Diagnostics</h1>
  
  <div class="section">
    <h2>Configuration Status</h2>
    <p><strong>Client ID:</strong> ${clientId ? clientId.substring(0, 20) + '...' : '❌ Missing'} ${clientId ? '<span class="status status-ok">✅ Configured</span>' : '<span class="status status-missing">❌ Missing</span>'}</p>
    <p><strong>Client Secret:</strong> ${clientSecret ? '••••••••' : '❌ Missing'} ${clientSecret ? '<span class="status status-ok">✅ Configured</span>' : '<span class="status status-missing">❌ Missing</span>'}</p>
    <p><strong>Ads Account ID:</strong> ${adsAccountId || '❌ Missing'} ${adsAccountId ? '<span class="status status-ok">✅ Configured</span>' : '<span class="status status-missing">❌ Missing</span>'}</p>
  </div>
  
  <div class="section">
    <h2>⚠️ Common LinkedIn OAuth Errors</h2>
    
    <h3>Error: "redirect_uri does not match"</h3>
    <p class="warning">Your OAuth redirect URI is not configured correctly.</p>
    <p><strong>Fix:</strong></p>
    <ol>
      <li>Go to <a href="https://www.linkedin.com/developers/apps" target="_blank">LinkedIn Developer Console</a></li>
      <li>Select your app</li>
      <li>Go to <strong>Auth</strong> tab</li>
      <li>Under "OAuth 2.0 Settings", add this exact URL to <strong>Authorized redirect URLs</strong>:</li>
    </ol>
    <div class="code">https://vtnamsports.spartancapital.com.au/api/oauth/linkedin/callback</div>
    <p style="margin-top: 10px;">⚠️ <strong>Important:</strong> The URL must be HTTPS and match exactly (no trailing slash)</p>
    
    <h3>Error: "Access token expired"</h3>
    <p class="warning">LinkedIn access tokens expire after 60 days.</p>
    <p><strong>Fix:</strong></p>
    <ol>
      <li>Click "Disconnect LinkedIn" below</li>
      <li>Click "Connect to LinkedIn" in the Analytics tab</li>
      <li>Grant all requested permissions</li>
    </ol>
    
    <h3>Error: "Invalid permissions" or "Insufficient scope"</h3>
    <p class="warning">Your app doesn't have the required scopes/permissions.</p>
    <p><strong>Fix:</strong></p>
    <ol>
      <li>Go to <a href="https://www.linkedin.com/developers/apps" target="_blank">LinkedIn Developer Console</a></li>
      <li>Select your app</li>
      <li>Go to <strong>Products</strong> tab</li>
      <li>Request access to these products:
        <ul>
          <li>✅ <strong>Advertising API</strong> (required for Ads data)</li>
          <li>✅ <strong>Marketing Developer Platform</strong> (required for campaign analytics)</li>
        </ul>
      </li>
      <li>Wait for approval (can take 1-2 business days)</li>
      <li>Required OAuth scopes: <code>r_ads</code>, <code>r_ads_reporting</code></li>
    </ol>
  </div>
  
  <div class="section">
    <h2>Quick Actions</h2>
    <button class="disconnect" onclick="disconnectLinkedIn()">🔴 Disconnect LinkedIn</button>
    <button onclick="window.location.href='/admin?tab=analytics'">Go to Analytics Tab</button>
    <button onclick="window.open('https://www.linkedin.com/developers/apps', '_blank')">Open Developer Console</button>
  </div>
  
  <div class="section">
    <h2>📋 Step-by-Step Setup</h2>
    <h3>Step 1: Create LinkedIn App</h3>
    <ol>
      <li>Go to <a href="https://www.linkedin.com/developers/apps" target="_blank">LinkedIn Developer Portal</a></li>
      <li>Click <strong>Create app</strong></li>
      <li>Fill in app details (name, company page, etc.)</li>
      <li>Accept terms and create the app</li>
    </ol>
    
    <h3>Step 2: Configure OAuth</h3>
    <ol>
      <li>In your app, go to <strong>Auth</strong> tab</li>
      <li>Copy your <strong>Client ID</strong> and <strong>Client Secret</strong></li>
      <li>Add this redirect URI under <strong>OAuth 2.0 Settings</strong>:</li>
    </ol>
    <div class="code">https://vtnamsports.spartancapital.com.au/api/oauth/linkedin/callback</div>
    
    <h3>Step 3: Request API Access</h3>
    <ol>
      <li>Go to <strong>Products</strong> tab</li>
      <li>Request access to:
        <ul>
          <li><strong>Advertising API</strong></li>
          <li><strong>Marketing Developer Platform</strong></li>
        </ul>
      </li>
      <li>Complete the application form</li>
      <li>Wait for LinkedIn approval (1-2 business days)</li>
    </ol>
    
    <h3>Step 4: Add Credentials to Replit</h3>
    <ol>
      <li>Go to Replit Secrets (lock icon in sidebar)</li>
      <li>Add these secrets:
        <ul>
          <li><code>LINKEDIN_CLIENT_ID</code> = Your Client ID</li>
          <li><code>LINKEDIN_CLIENT_SECRET</code> = Your Client Secret</li>
          <li><code>LINKEDIN_ADS_ACCOUNT_ID</code> = Your Ads Account ID (find in Campaign Manager)</li>
        </ul>
      </li>
    </ol>
    
    <h3>Step 5: Connect</h3>
    <ol>
      <li>Go to Admin → Analytics tab</li>
      <li>Click "Connect to LinkedIn"</li>
      <li>Authorize the app with all requested permissions</li>
    </ol>
  </div>
  
  <script>
    async function disconnectLinkedIn() {
      if (confirm('Disconnect LinkedIn? You can reconnect anytime.')) {
        try {
          const response = await fetch('/api/oauth/linkedin', {
            method: 'DELETE',
            credentials: 'include'
          });
          if (response.ok) {
            alert('✅ Disconnected from LinkedIn! Redirecting to Analytics...');
            window.location.href = '/admin?tab=analytics';
          } else {
            alert('❌ Failed to disconnect');
          }
        } catch (error) {
          alert('❌ Error: ' + error.message);
        }
      }
    }
  </script>
</body>
</html>
      `;
      
      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (error: any) {
      console.error("Error checking LinkedIn config:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Analytics Data Endpoints
  const { googleAnalyticsService } = await import('../google-analytics-service');
  const { facebookAnalyticsService } = await import('../facebook-analytics-service');
  const { analyticsService } = await import('../analytics-service');

  // Get Google Analytics data
  app.get("/api/analytics/google", requireAuth, async (req, res) => {
    try {
      const { startDate = '30daysAgo', endDate = 'today' } = req.query;
      
      // Check if Google OAuth is connected
      const googleConnection = await storage.getOAuthConnectionByProvider('google');
      if (!googleConnection) {
        return void res.json({ 
          error: "Google not connected. Please connect Google in the Analytics tab.",
          needsConnection: true,
          campaigns: [],
          traffic: [],
          summary: null
        });
      }
      
      const errors: string[] = [];
      let hasOAuthError = false;
      
      const [campaigns, traffic, summary] = await Promise.all([
        googleAnalyticsService.getGoogleAdsCampaigns(startDate as string, endDate as string).catch((e) => { 
          console.error('[Google Ads API Error]:', e.message);
          errors.push('Google Ads API failed');
          if (e.message?.includes('OAuth') || e.message?.includes('401') || e.message?.includes('invalid_grant')) {
            hasOAuthError = true;
          }
          return [];
        }),
        googleAnalyticsService.getGA4Traffic(startDate as string, endDate as string).catch((e) => {
          console.error('[GA4 API Error]:', e.message);
          errors.push('Google Analytics 4 API failed');
          if (e.message?.includes('OAuth') || e.message?.includes('401') || e.message?.includes('invalid_grant')) {
            hasOAuthError = true;
          }
          return [];
        }),
        googleAnalyticsService.getSummaryMetrics(startDate as string, endDate as string).catch((e) => {
          console.error('[GA4 Summary API Error]:', e.message);
          errors.push('Google Analytics summary failed');
          if (e.message?.includes('OAuth') || e.message?.includes('401') || e.message?.includes('invalid_grant')) {
            hasOAuthError = true;
          }
          return null;
        }),
      ]);
      
      res.json({ 
        campaigns, 
        traffic, 
        summary,
        errors: errors.length > 0 ? errors : undefined,
        needsReconnection: hasOAuthError
      });
    } catch (error: any) {
      console.error("Error fetching Google analytics:", error);
      res.status(500).json({ 
        error: "Failed to fetch Google Analytics data. Please try reconnecting.",
        needsReconnection: true,
        campaigns: [],
        traffic: [],
        summary: null
      });
    }
  });

  // Get Facebook Analytics data
  app.get("/api/analytics/facebook", requireAuth, async (req, res) => {
    try {
      const { startDate = '30daysAgo', endDate = 'today' } = req.query;
      
      // Check if Facebook OAuth is connected
      const facebookConnection = await storage.getOAuthConnectionByProvider('facebook');
      if (!facebookConnection) {
        return void res.json({ 
          error: "Facebook not connected. Please connect Facebook in the Analytics tab.",
          needsConnection: true,
          campaigns: [],
          pageInsights: null,
          summary: null
        });
      }
      
      const errors: string[] = [];
      let hasOAuthError = false;
      
      const [campaigns, pageInsights, summary] = await Promise.all([
        facebookAnalyticsService.getFacebookAdsCampaigns(startDate as string, endDate as string).catch((e) => {
          console.error('[Facebook Ads API Error]:', e.message);
          errors.push('Facebook Ads API failed');
          if (e.message?.includes('OAuth') || e.message?.includes('190') || e.message?.includes('invalid_grant')) {
            hasOAuthError = true;
          }
          return [];
        }),
        facebookAnalyticsService.getPageInsights(startDate as string, endDate as string).catch((e) => {
          console.error('[Facebook Page Insights API Error]:', e.message);
          errors.push('Facebook Page Insights failed');
          if (e.message?.includes('OAuth') || e.message?.includes('190') || e.message?.includes('invalid_grant')) {
            hasOAuthError = true;
          }
          return null;
        }),
        facebookAnalyticsService.getSummaryMetrics(startDate as string, endDate as string).catch((e) => {
          console.error('[Facebook Summary API Error]:', e.message);
          errors.push('Facebook summary failed');
          if (e.message?.includes('OAuth') || e.message?.includes('190') || e.message?.includes('invalid_grant')) {
            hasOAuthError = true;
          }
          return null;
        }),
      ]);
      
      res.json({ 
        campaigns, 
        pageInsights, 
        summary,
        errors: errors.length > 0 ? errors : undefined,
        needsReconnection: hasOAuthError
      });
    } catch (error: any) {
      console.error("Error fetching Facebook analytics:", error);
      res.status(500).json({ 
        error: "Failed to fetch Facebook Ads data. Please try reconnecting.",
        needsReconnection: true,
        campaigns: [],
        pageInsights: null,
        summary: null
      });
    }
  });

  // Get LinkedIn Analytics data
  app.get("/api/analytics/linkedin", requireAuth, async (req, res) => {
    try {
      const { dateRange = 'last_7_days' } = req.query;
      
      // Check if LinkedIn OAuth is connected
      const linkedinConnection = await storage.getOAuthConnectionByProvider('linkedin-social');
      if (!linkedinConnection) {
        return void res.json({ 
          error: "LinkedIn not connected. Please connect LinkedIn in the Social Media tab.",
          needsConnection: true,
          campaigns: [],
          impressions: 0,
          clicks: 0,
          conversions: 0,
          spend: 0,
          ctr: 0,
          cpc: 0,
          cpa: 0
        });
      }
      
      const linkedinData = await analyticsService.getLinkedInAdsData(dateRange as string).catch((error) => {
        console.error("Error fetching LinkedIn analytics:", error.message);
        const isOAuthError = error.message?.includes('OAuth') || error.message?.includes('401') || error.message?.includes('invalid_grant');
        return { 
          campaigns: [], 
          impressions: 0, 
          clicks: 0, 
          conversions: 0, 
          spend: 0, 
          ctr: 0, 
          cpc: 0, 
          cpa: 0,
          error: 'LinkedIn Ads API failed',
          needsReconnection: isOAuthError
        };
      });
      
      res.json(linkedinData);
    } catch (error: any) {
      console.error("Error fetching LinkedIn analytics:", error);
      res.status(500).json({ 
        error: "Failed to fetch LinkedIn Ads data. Please try reconnecting.",
        needsReconnection: true,
        campaigns: [],
        impressions: 0,
        clicks: 0,
        conversions: 0,
        spend: 0,
        ctr: 0,
        cpc: 0,
        cpa: 0
      });
    }
  });

  // Get combined analytics summary
  app.get("/api/analytics/summary", requireAuth, async (req, res) => {
    try {
      const { startDate = '30daysAgo', endDate = 'today' } = req.query;
      
      const [googleData, facebookData, linkedinData] = await Promise.all([
        googleAnalyticsService.getSummaryMetrics(startDate as string, endDate as string).catch(() => null),
        facebookAnalyticsService.getSummaryMetrics(startDate as string, endDate as string).catch(() => null),
        analyticsService.getLinkedInAdsData('last_7_days').catch(() => null),
      ]);
      
      // Combine metrics
      const combined = {
        google: googleData,
        facebook: facebookData,
        linkedin: linkedinData,
        total: {
          adSpend: (googleData?.adSpend || 0) + (facebookData?.adSpend || 0) + (linkedinData?.spend || 0),
          impressions: (googleData?.impressions || 0) + (facebookData?.impressions || 0) + (linkedinData?.impressions || 0),
          clicks: (googleData?.clicks || 0) + (facebookData?.clicks || 0) + (linkedinData?.clicks || 0),
          conversions: (googleData?.conversions || 0) + (facebookData?.conversions || 0) + (linkedinData?.conversions || 0),
          users: googleData?.users || 0,
        },
      };
      
      res.json(combined);
    } catch (error: any) {
      console.error("Error fetching analytics summary:", error);
      res.status(500).json({ error: error.message || "Failed to fetch analytics summary" });
    }
  });

  // ── Pitch Deck Access Gate ──────────────────────────────────────────────
  // Submit an access request (public)
  app.post("/api/pitch-deck/request", async (req, res) => {
    try {
      const { name, email, company, message } = req.body;
      if (!name || !email) return void res.status(400).json({ error: "Name and email are required" });
      const normalised = email.toLowerCase().trim();
      const existing = await storage.getPitchDeckRequestByEmail(normalised);
      if (existing) {
        return void res.json({ status: existing.status, alreadyRequested: true });
      }
      const request = await storage.createPitchDeckRequest({ name, email: normalised, company: company || null, message: message || null });
      res.json({ status: "pending", id: request.id });
      // Fire-and-forget admin notification
      sendPitchDeckRequestNotificationEmail({ name, email: normalised, company: company || null, message: message || null }).catch((err) => {
        logger.error({ err }, "Failed to send pitch deck request notification");
      });
      // Fire-and-forget: central contacts + deal tag
      upsertLeadCentral({ email: normalised, name, company: company || null, dealSlug: "vtnam-sports", source: "form-pitch-deck" }).catch(() => {});
    } catch (error: any) {
      req.log.error({ error }, "Pitch deck request error");
      res.status(500).json({ error: "Failed to submit request" });
    }
  });

  // Check status by email (public)
  app.get("/api/pitch-deck/status", async (req, res) => {
    try {
      const email = (req.query.email as string || "").toLowerCase().trim();
      if (!email) return void res.status(400).json({ error: "Email required" });
      const existing = await storage.getPitchDeckRequestByEmail(email);
      if (!existing) return void res.json({ found: false });
      res.json({ found: true, status: existing.status });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to check status" });
    }
  });

  // Verify access token (public)
  app.get("/api/pitch-deck/verify", handleVerifyToken);

  // List all requests (admin)
  app.get("/api/pitch-deck/requests", requireAuth, async (req, res) => {
    try {
      const requests = await storage.getAllPitchDeckRequests();
      res.json(requests);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch requests" });
    }
  });

  // Approve a request (admin) — generates token and emails the user.
  // Uses an atomic conditional UPDATE so that concurrent double-approves cannot
  // issue two tokens or dispatch two emails.
  app.post("/api/pitch-deck/approve/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const token = crypto.randomUUID();
      const expiryDays = parseInt(process.env.PITCH_DECK_LINK_EXPIRY_DAYS || "30", 10);
      const tokenExpiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);

      // Atomically write the approval only if the row is not already approved.
      // Only the first concurrent caller gets claimed:true; all others get claimed:false.
      const result = await storage.approveIfPending(id, {
        accessToken: token,
        tokenExpiresAt,
        reviewedAt: new Date(),
      });

      if (!result) {
        return void res.status(404).json({ error: "Request not found" });
      }

      if (!result.claimed) {
        // Another concurrent call (or a previous approval) already owns the token.
        return void res.status(409).json({
          error: "Request is already approved",
          token: result.row.accessToken!,
          emailSent: result.row.emailSent ?? false,
          name: result.row.name,
          email: result.row.email,
          alreadyApproved: true,
        });
      }

      // This call is the winner — send the email and stamp emailSent.
      const { row } = result;
      const accessUrl = `https://vtnamsports.spartancapital.com.au/pitch-deck?token=${token}`;
      const expiryDate = tokenExpiresAt.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
      const emailSent = await sendInvestorAccessEmail({ to: row.email, name: row.name, accessUrl, expiryDate });
      const final = await storage.updatePitchDeckRequest(id, { emailSent });
      res.json({ success: true, token, emailSent, name: final?.name, email: final?.email, request: final });
    } catch (error: any) {
      req.log.error({ err: error }, "Approve pitch deck error");
      res.status(500).json({ error: "Failed to approve request" });
    }
  });

  // Resend access email for an already-approved request (admin)
  app.post("/api/pitch-deck/resend/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const existing = await storage.getPitchDeckRequestById(id);
      if (!existing || existing.status !== "approved" || !existing.accessToken) {
        return void res.status(400).json({ error: "Request is not approved or has no token" });
      }
      const accessUrl = `https://vtnamsports.spartancapital.com.au/pitch-deck?token=${existing.accessToken}`;
      const expiryDate = existing.tokenExpiresAt
        ? new Date(existing.tokenExpiresAt).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })
        : "30 days from approval";
      const emailSent = await sendInvestorAccessEmail({ to: existing.email, name: existing.name, accessUrl, expiryDate });
      const updated = await storage.updatePitchDeckRequest(id, { emailSent });
      res.json({ success: true, emailSent, request: updated });
    } catch (error: any) {
      req.log.error({ err: error }, "Resend pitch deck email error");
      res.status(500).json({ error: "Failed to resend email" });
    }
  });

  // Deny a request (admin)
  app.post("/api/pitch-deck/deny/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const updated = await storage.updatePitchDeckRequest(id, {
        status: "denied",
        reviewedAt: new Date(),
      });
      res.json({ success: true, request: updated });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to deny request" });
    }
  });

  // Extend (or reset) access for an approved/expired request — issues a new token without wiping review history
  app.post("/api/pitch-deck/extend/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const existing = await storage.getPitchDeckRequestById(id);
      if (!existing) return void res.status(404).json({ error: "Request not found" });
      if (existing.status !== "approved") {
        return void res.status(400).json({ error: "Only approved requests can be extended" });
      }
      // Issue a new token and reset the expiry window; reviewedAt is NOT included so it is preserved
      const token = crypto.randomUUID();
      const expiryDays = parseInt(process.env.PITCH_DECK_LINK_EXPIRY_DAYS || "30", 10);
      const tokenExpiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);
      await storage.updatePitchDeckRequest(id, { accessToken: token, tokenExpiresAt });
      // Resend the access email with the new link — same delivery path as approve and resend
      const accessUrl = `https://vtnamsports.spartancapital.com.au/pitch-deck?token=${token}`;
      const expiryDate = tokenExpiresAt.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
      const sendSucceeded = await sendInvestorAccessEmail({ to: existing.email, name: existing.name, accessUrl, expiryDate });
      // Preserve historical emailSent: only update to true on success; never downgrade a true→false
      const emailSent = sendSucceeded ? true : existing.emailSent ?? false;
      const updated = await storage.updatePitchDeckRequest(id, { emailSent });
      res.json({ success: true, token, emailSent, accessUrl, request: updated });
    } catch (error: any) {
      req.log.error({ err: error }, "Extend pitch deck error");
      res.status(500).json({ error: "Failed to extend access" });
    }
  });

  // SSE + revoke handlers share a sseClients Map via the factory
  const { handlePitchDeckEvents, handleRevokePitchDeck } = createPitchDeckSSEHandlers();

  // Stream revocation events to an open deck session (public — requires a valid token)
  app.get("/api/pitch-deck/events", handlePitchDeckEvents);

  // Revoke access for an already-approved request (admin) — clears token so the link stops working
  app.post("/api/pitch-deck/revoke/:id", requireAuth, handleRevokePitchDeck);

  // Log a slide view event (public — requires a valid token)
  app.post("/api/pitch-deck/view", handleLogSlideView);

  // Get view summary for an approved request (admin)
  app.get("/api/pitch-deck/views/:requestId", requireAuth, async (req, res) => {
    try {
      const { requestId } = req.params;
      const request = await storage.getPitchDeckRequestById(requestId);
      if (!request) return void res.status(404).json({ error: "Request not found" });
      if (!request.accessToken) return void res.json({ viewCount: 0, lastViewedAt: null, maxSlideReached: 0 });
      const summary = await storage.getPitchDeckViewSummary(request.accessToken);
      res.json(summary);
    } catch (error: any) {
      req.log.error({ err: error }, "Failed to fetch pitch deck view summary");
      res.status(500).json({ error: "Failed to fetch view summary" });
    }
  });

  // Get per-slide breakdown for an approved request (admin)
  app.get("/api/pitch-deck/views/:requestId/breakdown", requireAuth, handleGetSlideBreakdown);

  // Aggregate VTNAM slide engagement across all approved investors (admin)
  app.get("/api/pitch-deck/aggregate-breakdown", requireAuth, async (req, res) => {
    try {
      const breakdown = await storage.getSlideAggregateBreakdown();
      res.json(breakdown);
    } catch (error: any) {
      req.log.error({ err: error }, "Failed to fetch aggregate pitch deck breakdown");
      res.status(500).json({ error: "Failed to fetch aggregate slide engagement" });
    }
  });

  // ─── BREVO CRM ROUTES ────────────────────────────────────────────────────────

  app.get("/api/admin/brevo/stats", requireAuth, async (req, res) => {
    try {
      const apiKey = process.env.BREVO_API_KEY;
      if (!apiKey) return void res.status(503).json({ error: "Brevo API key not configured" });
      const [account, contacts, sent] = await Promise.all([
        fetch("https://api.brevo.com/v3/account", { headers: { "api-key": apiKey } }).then(r => r.json()),
        fetch("https://api.brevo.com/v3/contacts?limit=1", { headers: { "api-key": apiKey } }).then(r => r.json()),
        fetch("https://api.brevo.com/v3/emailCampaigns?limit=1&type=classic&status=sent", { headers: { "api-key": apiKey } }).then(r => r.json()),
      ]);
      res.json({ account, totalContacts: (contacts as any).count || 0, totalCampaignsSent: (sent as any).count || 0 });
    } catch (error: any) {
      req.log.error({ err: error }, "Brevo stats error");
      res.status(500).json({ error: "Failed to fetch Brevo stats" });
    }
  });

  app.get("/api/admin/brevo/contacts", requireAuth, async (req, res) => {
    try {
      const apiKey = process.env.BREVO_API_KEY;
      if (!apiKey) return void res.status(503).json({ error: "Brevo API key not configured" });
      const { limit = "50", offset = "0", search = "" } = req.query as Record<string, string>;
      let url = `https://api.brevo.com/v3/contacts?limit=${limit}&offset=${offset}&sort=desc`;
      if (search) url += `&emailLike=${encodeURIComponent(search)}`;
      const data = await fetch(url, { headers: { "api-key": apiKey } }).then(r => r.json());
      res.json(data);
    } catch (error: any) {
      req.log.error({ err: error }, "Brevo contacts error");
      res.status(500).json({ error: "Failed to fetch Brevo contacts" });
    }
  });

  // Fetch ALL Brevo contacts (paginated) for bulk send — no display limit
  app.get("/api/admin/brevo/contacts/all", requireAuth, async (req, res) => {
    try {
      const apiKey = process.env.BREVO_API_KEY;
      if (!apiKey) return void res.status(503).json({ error: "Brevo API key not configured" });
      const allContacts: any[] = [];
      const pageSize = 1000;
      const maxContacts = 5000;
      for (let offset = 0; offset < maxContacts; offset += pageSize) {
        const url = `https://api.brevo.com/v3/contacts?limit=${pageSize}&offset=${offset}&sort=desc`;
        const page: any = await fetch(url, { headers: { "api-key": apiKey } }).then(r => r.json());
        const batch: any[] = page.contacts || [];
        allContacts.push(...batch);
        if (batch.length < pageSize) break;
      }
      res.json({ contacts: allContacts, count: allContacts.length });
    } catch (error: any) {
      req.log.error({ err: error }, "Brevo contacts/all error");
      res.status(500).json({ error: "Failed to fetch all Brevo contacts" });
    }
  });

  app.get("/api/admin/brevo/campaigns", requireAuth, async (req, res) => {
    try {
      const apiKey = process.env.BREVO_API_KEY;
      if (!apiKey) return void res.status(503).json({ error: "Brevo API key not configured" });
      const { limit = "30", offset = "0", status = "" } = req.query as Record<string, string>;
      let url = `https://api.brevo.com/v3/emailCampaigns?limit=${limit}&offset=${offset}&type=classic`;
      if (status && status !== "all") url += `&status=${status}`;
      const data = await fetch(url, { headers: { "api-key": apiKey } }).then(r => r.json());
      res.json(data);
    } catch (error: any) {
      req.log.error({ err: error }, "Brevo campaigns error");
      res.status(500).json({ error: "Failed to fetch Brevo campaigns" });
    }
  });

  app.get("/api/admin/brevo/lists", requireAuth, async (req, res) => {
    try {
      const apiKey = process.env.BREVO_API_KEY;
      if (!apiKey) return void res.status(503).json({ error: "Brevo API key not configured" });
      const data = await fetch("https://api.brevo.com/v3/contacts/lists?limit=50", { headers: { "api-key": apiKey } }).then(r => r.json());
      res.json(data);
    } catch (error: any) {
      req.log.error({ err: error }, "Brevo lists error");
      res.status(500).json({ error: "Failed to fetch Brevo lists" });
    }
  });

  // ── Transactional email template ─────────────────────────────────────────────
  function buildTransactionalEmailHtml(opts: {
    toName: string;
    subject: string;
    bodyHtml: string;
  }): string {
    const greeting = opts.toName ? `Dear ${opts.toName.split(" ")[0]},` : "Dear Investor,";
    // Convert plain-text newlines to <br> if content isn't already HTML
    const body = (opts.bodyHtml.includes("<br") || opts.bodyHtml.includes("<p"))
      ? opts.bodyHtml
      : opts.bodyHtml.replace(/\n/g, "<br>");
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${opts.subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#0f172a;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0f172a;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,0.4);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 50%,#0f172a 100%);padding:0;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="padding:40px 40px 0 40px;text-align:center;">
                    <img src="https://vtnamsports.spartancapital.com.au/logo-email.png" alt="Spartan Capital Management" width="160" style="display:block;margin:0 auto 20px auto;max-width:160px;" />
                    <div style="width:60px;height:2px;background:linear-gradient(90deg,transparent,#c9a84c,transparent);margin:0 auto 24px auto;"></div>
                    <h1 style="margin:0;font-size:22px;font-weight:300;color:#f8fafc;letter-spacing:1px;line-height:1.3;">${opts.subject}</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:24px 40px 40px 40px;text-align:center;">
                    <div style="width:80px;height:1px;background:linear-gradient(90deg,transparent,#c9a84c,transparent);margin:0 auto;"></div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 40px 0 40px;color:#1e293b;line-height:1.8;font-size:15px;">
              <p style="margin:0 0 20px 0;font-size:15px;color:#334155;">${greeting}</p>
              <div style="color:#334155;font-size:15px;line-height:1.8;">${body}</div>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding:32px 40px 0 40px;">
              <div style="height:1px;background:linear-gradient(90deg,transparent,#e2e8f0,transparent);"></div>
            </td>
          </tr>

          <!-- Signature -->
          <tr>
            <td style="padding:24px 40px 0 40px;">
              <table cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="vertical-align:top;">
                    <p style="margin:0;font-size:14px;font-weight:700;color:#1e293b;">Darren Patterson</p>
                    <p style="margin:2px 0;font-size:12px;color:#c9a84c;font-weight:600;letter-spacing:0.5px;">Director</p>
                    <p style="margin:6px 0 0 0;font-size:12px;color:#64748b;line-height:1.9;">
                      Email: <a href="mailto:contact@spartancapital.com.au" style="color:#c9a84c;text-decoration:none;">contact@spartancapital.com.au</a><br>
                      Level 26, 1 Bligh St, Sydney NSW 2000<br>
                      Phone: +61(02) 8226 8592<br>
                      M (AU): +61 427 534 959<br>
                      M (UK): +4477 4100 3145<br>
                      M (UAE): +971 528944604<br>
                      Web: <a href="https://www.spartancapital.com.au" style="color:#c9a84c;text-decoration:none;">www.spartancapital.com.au</a>
                    </p>
                    <div style="margin-top:16px;">
                      <img src="https://vtnamsports.spartancapital.com.au/logo-email.png" alt="Spartan Capital Management" width="120" style="display:block;max-width:120px;" />
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Legal Disclaimer -->
          <tr>
            <td style="padding:20px 40px 0 40px;">
              <div style="height:1px;background:linear-gradient(90deg,transparent,#e2e8f0,transparent);"></div>
              <p style="margin:14px 0 0 0;font-size:10px;color:#94a3b8;line-height:1.7;">
                NOTICE: If received in error, please destroy, and notify sender. Sender does not intend to waive confidentiality or privilege. Use of this email is prohibited when received in error. &ldquo;Spartan&rdquo; refers to Spartan Capital Management Pty Ltd (ABN: 43 626 331 217) (Australian Financial Services Licence No: 514394). Because this document has been prepared without consideration of any specific client&rsquo;s investment objectives, financial situation or needs, a Spartan Capital investment adviser should be consulted before any investment decision is made. While this document is based on the information from sources which are considered reliable, Spartan, its directors, employees and consultants do not represent, warrant or guarantee, expressly or impliedly, that the information contained in this document is complete or accurate. Spartan does not accept any responsibility to inform you of any matter that subsequently comes to its notice, which may affect any of the information contained in this document. This document is a private communication to clients and is not intended for public circulation or for the use of any third party, without the prior approval of Spartan. Disclosure of Interest: Spartan receives commission from dealing in securities and its authorised representatives, or introducers of business, may directly share in this commission. Spartan and its associates may hold shares in the companies recommended.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 40px 24px 40px;background-color:#f8fafc;margin-top:20px;">
              <p style="margin:0;font-size:11px;color:#94a3b8;line-height:1.6;text-align:center;">
                &copy; ${new Date().getFullYear()} Spartan Capital Management Pty Ltd &middot; ABN: 43 626 331 217 &middot; AFSL: 514394
              </p>
              <p style="margin:8px 0 0 0;font-size:11px;color:#94a3b8;text-align:center;">
                You are receiving this email because you expressed interest in Spartan Capital investment opportunities.<br>
                <a href="{{ unsubscribe }}" style="color:#c9a84c;text-decoration:underline;font-size:11px;">Unsubscribe</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  // Send a transactional email via Brevo (and log it)
  app.post("/api/admin/brevo/send-email", requireAuth, async (req, res) => {
    try {
      const apiKey = process.env.BREVO_API_KEY;
      if (!apiKey) return void res.status(503).json({ error: "Brevo API key not configured" });
      const { to, toName, subject, htmlContent, templateId, templateName } = req.body as Record<string, string>;
      if (!to || !subject || !htmlContent) {
        return void res.status(400).json({ error: "Missing required fields: to, subject, htmlContent" });
      }
      const wrappedHtml = buildTransactionalEmailHtml({
        toName: toName || "",
        subject,
        bodyHtml: htmlContent,
      });
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: { name: "Darren Patterson", email: "dp@spartancapital.com.au" },
          to: [{ email: to, name: toName || to }],
          subject,
          htmlContent: wrappedHtml,
          textContent: htmlContent.replace(/<[^>]+>/g, ""),
        }),
      });
      const data = await response.json() as any;
      if (!response.ok) return void res.status(response.status).json({ error: data.message || "Brevo rejected the request" });
      // Log the send
      await storage.logTransactionalEmailSend({
        toEmail: to,
        toName: toName || null,
        subject,
        templateId: templateId || null,
        templateName: templateName || null,
        brevoMessageId: data.messageId || null,
      });
      res.json({ success: true, messageId: data.messageId });
    } catch (error: any) {
      req.log.error({ err: error }, "Brevo send-email error");
      res.status(500).json({ error: "Failed to send email" });
    }
  });

  // ── Email Templates CRUD ─────────────────────────────────────────────────────
  app.get("/api/admin/email-templates", requireAuth, async (req, res) => {
    try {
      const templates = await storage.getAllEmailTemplates();
      res.json(templates);
    } catch (error: any) {
      req.log.error({ err: error }, "Get email templates error");
      res.status(500).json({ error: "Failed to fetch templates" });
    }
  });

  app.post("/api/admin/email-templates", requireAuth, async (req, res) => {
    try {
      const { name, subject, body } = req.body as { name: string; subject: string; body: string };
      if (!name || !subject || !body) return void res.status(400).json({ error: "name, subject and body are required" });
      const template = await storage.createEmailTemplate({ name, subject, body });
      res.json(template);
    } catch (error: any) {
      req.log.error({ err: error }, "Create email template error");
      res.status(500).json({ error: "Failed to create template" });
    }
  });

  app.put("/api/admin/email-templates/:id", requireAuth, async (req, res) => {
    try {
      const { name, subject, body } = req.body as Partial<{ name: string; subject: string; body: string }>;
      const template = await storage.updateEmailTemplate(req.params.id, { name, subject, body });
      res.json(template);
    } catch (error: any) {
      req.log.error({ err: error }, "Update email template error");
      res.status(500).json({ error: "Failed to update template" });
    }
  });

  app.delete("/api/admin/email-templates/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteEmailTemplate(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      req.log.error({ err: error }, "Delete email template error");
      res.status(500).json({ error: "Failed to delete template" });
    }
  });

  // ── Transactional Send History ────────────────────────────────────────────────
  app.get("/api/admin/email-sends", requireAuth, async (req, res) => {
    try {
      const sends = await storage.getTransactionalEmailSends(500);
      res.json(sends);
    } catch (error: any) {
      req.log.error({ err: error }, "Get email sends error");
      res.status(500).json({ error: "Failed to fetch send history" });
    }
  });

  app.get("/api/admin/email-sends/:email", requireAuth, async (req, res) => {
    try {
      const sends = await storage.getTransactionalEmailSendsByEmail(req.params.email);
      res.json(sends);
    } catch (error: any) {
      req.log.error({ err: error }, "Get email sends by email error");
      res.status(500).json({ error: "Failed to fetch send history for contact" });
    }
  });

  // ── Bulk transactional send ──────────────────────────────────────────────────
  app.post("/api/admin/brevo/bulk-send", requireAuth, async (req, res) => {
    try {
      const apiKey = process.env.BREVO_API_KEY;
      if (!apiKey) return void res.status(503).json({ error: "Brevo API key not configured" });
      const { recipients, subject, htmlContent, templateId, templateName } = req.body as {
        recipients: Array<{ email: string; name?: string }>;
        subject: string;
        htmlContent: string;
        templateId?: string;
        templateName?: string;
      };
      if (!recipients?.length || !subject || !htmlContent) {
        return void res.status(400).json({ error: "recipients, subject and htmlContent are required" });
      }
      let sent = 0; let failed = 0;
      const errors: string[] = [];
      for (const r of recipients) {
        try {
          const wrappedHtml = buildTransactionalEmailHtml({ toName: r.name || "", subject, bodyHtml: htmlContent });
          const brevoRes = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: { "api-key": apiKey, "Content-Type": "application/json" },
            body: JSON.stringify({
              sender: { name: "Darren Patterson", email: "dp@spartancapital.com.au" },
              to: [{ email: r.email, name: r.name || r.email }],
              subject,
              htmlContent: wrappedHtml,
              textContent: htmlContent.replace(/<[^>]+>/g, ""),
            }),
          });
          const brevoData = await brevoRes.json() as any;
          if (!brevoRes.ok) { failed++; errors.push(`${r.email}: ${brevoData.message}`); continue; }
          await storage.logTransactionalEmailSend({
            toEmail: r.email,
            toName: r.name || null,
            subject,
            templateId: templateId || null,
            templateName: templateName || null,
            brevoMessageId: brevoData.messageId || null,
          });
          sent++;
          // Throttle: 10 sends/second max to stay within Brevo limits
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (e: any) { failed++; errors.push(`${r.email}: ${e.message}`); }
      }
      res.json({ success: true, sent, failed, errors: errors.slice(0, 10) });
    } catch (error: any) {
      req.log.error({ err: error }, "Bulk send error");
      res.status(500).json({ error: "Bulk send failed" });
    }
  });

  // Bulk sync all existing enquiries to Brevo
  app.post("/api/admin/brevo/sync-enquiries", requireAuth, async (req, res) => {
    try {
      const apiKey = process.env.BREVO_API_KEY;
      if (!apiKey) return void res.status(503).json({ error: "Brevo API key not configured" });
      const enquiries = await storage.getAllInvestorEnquiries();
      let synced = 0; let failed = 0;
      for (const e of enquiries) {
        try {
          await syncContactToBrevo({
            email: e.email,
            name: e.name,
            phone: (e as any).phone ?? null,
            investmentAmount: (e as any).investmentAmount ?? null,
            country: (e as any).country ?? null,
            city: (e as any).city ?? null,
          });
          synced++;
        } catch { failed++; }
      }
      res.json({ success: true, synced, failed, total: enquiries.length });
    } catch (error: any) {
      req.log.error({ err: error }, "Brevo sync-enquiries error");
      res.status(500).json({ error: "Failed to sync enquiries" });
    }
  });

  // ── Ethereal.AI routes ───────────────────────────────────────────────────────
  registerEtherealRoutes(app);
  registerCrmRoutes(app);
  registerClientRoutes(app);
  registerChatRoutes(app);

  const httpServer = createServer(app);

  return httpServer;
}
