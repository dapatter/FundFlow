import { type Request, type Response } from "express";
import { storage } from "../storage";

export async function handleLogSlideView(req: Request, res: Response): Promise<void> {
  try {
    const { token, slideIndex, timeSpentSeconds } = req.body;
    if (!token || slideIndex === undefined || slideIndex === null) {
      res.status(400).json({ error: "token and slideIndex are required" });
      return;
    }
    const pitchReq = await storage.getPitchDeckRequestByToken(token);
    if (!pitchReq || pitchReq.status !== "approved") {
      res.status(403).json({ error: "Invalid or revoked token" });
      return;
    }
    await storage.createPitchDeckView({
      token,
      slideIndex: Number(slideIndex),
      timeSpentSeconds: timeSpentSeconds != null ? Number(timeSpentSeconds) : null,
    });
    res.json({ ok: true });
  } catch (error: any) {
    (req as any).log?.error({ err: error }, "Failed to log pitch deck view");
    res.status(500).json({ error: "Failed to log view" });
  }
}

export async function handleGetSlideBreakdown(
  req: Request<{ requestId: string }>,
  res: Response,
): Promise<void> {
  try {
    const { requestId } = req.params;
    const pitchReq = await storage.getPitchDeckRequestById(requestId);
    if (!pitchReq) {
      res.status(404).json({ error: "Request not found" });
      return;
    }
    if (!pitchReq.accessToken) {
      res.json([]);
      return;
    }
    const breakdown = await storage.getSlideBreakdown(pitchReq.accessToken);
    res.json(breakdown);
  } catch (error: any) {
    (req as any).log?.error({ err: error }, "Failed to fetch slide breakdown");
    res.status(500).json({ error: "Failed to fetch slide breakdown" });
  }
}

/**
 * GET /api/pitch-deck/verify
 *
 * Verifies whether a token grants active access to the pitch deck.
 *
 * Response shape (MUST NOT change without updating PitchDeck.tsx polling logic):
 *   { valid: true,  name: string }                  — token is valid
 *   { valid: false, expired: true }                  — token exists but has expired
 *   { valid: false }                                 — token is revoked, unknown, or missing
 *
 * The client checks `data.valid` to decide whether to allow access.
 * When `!data.valid`, it uses `data.expired` to choose between:
 *   /?linkExpired=1   (expired)
 *   /?accessRevoked=1 (revoked / unknown)
 */
export async function handleVerifyToken(req: Request, res: Response): Promise<void> {
  try {
    const token = req.query.token as string;
    if (!token) {
      res.json({ valid: false });
      return;
    }
    const pitchReq = await storage.getPitchDeckRequestByToken(token);
    if (!pitchReq || pitchReq.status !== "approved") {
      res.json({ valid: false });
      return;
    }
    if (pitchReq.tokenExpiresAt && pitchReq.tokenExpiresAt < new Date()) {
      res.json({ valid: false, expired: true });
      return;
    }
    res.json({ valid: true, name: pitchReq.name });
  } catch (error: any) {
    (req as any).log?.error({ err: error }, "Failed to verify token");
    res.status(500).json({ error: "Failed to verify token" });
  }
}

/**
 * Factory that creates a matched pair of SSE handlers that share a single
 * `sseClients` Map.  Call once per server lifetime (i.e. once inside
 * `registerRoutes`) and mount the returned handlers on their respective routes.
 *
 * Extracting this into a factory makes the revocation event-emission logic
 * unit-testable without spinning up the full application server.
 */
export function createPitchDeckSSEHandlers() {
  const sseClients = new Map<string, Set<Response>>();

  /**
   * GET /api/pitch-deck/events
   *
   * Opens a Server-Sent Events stream for an active session.  The stream
   * emits a `revoked` event when the admin revokes the investor's access.
   * The client closes the stream and redirects to `/?accessRevoked=1` on
   * receiving that event.
   *
   * Returns 403 for any token that is not currently approved — this causes
   * the client's EventSource.onerror to fire, which then re-calls the verify
   * endpoint and redirects to `/?accessRevoked=1` if access was revoked.
   */
  async function handlePitchDeckEvents(req: Request, res: Response): Promise<void> {
    const token = req.query.token as string;
    if (!token) {
      res.status(400).end();
      return;
    }

    try {
      const pitchReq = await storage.getPitchDeckRequestByToken(token);
      if (!pitchReq || pitchReq.status !== "approved") {
        res.status(403).end();
        return;
      }
    } catch {
      res.status(500).end();
      return;
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    if (!sseClients.has(token)) sseClients.set(token, new Set());
    sseClients.get(token)!.add(res);

    res.write("event: connected\ndata: {}\n\n");

    const heartbeat = setInterval(() => {
      res.write(": heartbeat\n\n");
    }, 30_000);

    req.on("close", () => {
      clearInterval(heartbeat);
      const set = sseClients.get(token);
      if (set) {
        set.delete(res);
        if (set.size === 0) sseClients.delete(token);
      }
    });
  }

  /**
   * POST /api/pitch-deck/revoke/:id  (admin-only)
   *
   * Revokes an approved investor's access.  Before wiping the DB token it
   * pushes a `revoked` SSE event to every open deck session so the investor
   * is redirected immediately rather than waiting for their next verify poll.
   */
  async function handleRevokePitchDeck(
    req: Request<{ id: string }>,
    res: Response,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const existing = await storage.getPitchDeckRequestById(id);
      if (!existing) {
        res.status(404).json({ error: "Request not found" });
        return;
      }
      if (existing.status !== "approved") {
        res.status(400).json({ error: "Only approved requests can be revoked" });
        return;
      }

      const activeToken = existing.accessToken;
      if (activeToken) {
        const clients = sseClients.get(activeToken);
        if (clients) {
          for (const client of clients) {
            client.write("event: revoked\ndata: {}\n\n");
            client.end();
          }
          sseClients.delete(activeToken);
        }
      }

      const updated = await storage.updatePitchDeckRequest(id, {
        status: "revoked",
        accessToken: null,
        reviewedAt: new Date(),
      });
      res.json({ success: true, request: updated });
    } catch (error: any) {
      (req as any).log?.error({ err: error }, "Revoke pitch deck error");
      res.status(500).json({ error: "Failed to revoke access" });
    }
  }

  return { handlePitchDeckEvents, handleRevokePitchDeck, sseClients };
}
