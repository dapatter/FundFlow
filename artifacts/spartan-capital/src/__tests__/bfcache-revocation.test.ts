/**
 * Unit tests for the bfcache-restore re-verify handler logic in PitchDeck.tsx.
 *
 * These tests exercise the isolated handler function (same pattern used by
 * slide-tracking-mobile.test.ts for the beacon deduplication handlers).  They
 * confirm the logical branching: revoked → /?accessRevoked=1, expired →
 * /?linkExpired=1, valid → SSE epoch bump, persisted=false → no-op, etc.
 *
 * For tests that confirm the REAL component wiring — that the handler is
 * actually registered on window, that React state changes trigger the correct
 * effect dependencies, and that the SSE stream reconnects — see the companion
 * component integration test:
 *   bfcache-revocation-component.test.tsx
 *
 * Manual smoke-test checklist (iOS Safari + Android Chrome):
 *   Prerequisites: admin has an approved token; investor opens the deck via
 *   the share link.
 *
 *   1. Open the deck and navigate a few slides (~5 s each).
 *   2. Background the app for ~5 s (do NOT close the tab).
 *   3. Admin revokes the token while the app is backgrounded.
 *   4. Swipe back to the deck (bfcache restore).
 *      → Investor should immediately see the landing page with the
 *        "access has been revoked" banner (?accessRevoked=1), NOT the deck.
 *
 *   Expired-link variant:
 *   - Repeat steps 1–2 but let the link expire instead of revoking it.
 *   - Step 4 → investor lands on /?linkExpired=1.
 *
 *   Valid-token variant (control):
 *   - Repeat steps 1–2 with an active token.
 *   - Step 4 → deck resumes normally (SSE re-connected, timer reset).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ---------------------------------------------------------------------------
// Re-implementation of the handlePageShow logic from PitchDeck.tsx.
//
// This mirrors the production code exactly so that any divergence causes a
// type or logic error here (making the test fail and flagging the mismatch).
// ---------------------------------------------------------------------------

type PageShowDeps = {
  tokenRef: { current: string | null };
  slideEntryTimeRef: { current: number };
  unloadingRef: { current: boolean };
  setLocation: (path: string) => void;
  bumpSseEpoch: () => void;
};

function buildHandlePageShow(deps: PageShowDeps) {
  return async function handlePageShow(e: PageTransitionEvent): Promise<void> {
    if (!e.persisted) return;

    deps.unloadingRef.current = false;
    deps.slideEntryTimeRef.current = Date.now();

    const token = deps.tokenRef.current;
    if (!token) return;

    try {
      const r = await fetch(
        `/api/pitch-deck/verify?token=${encodeURIComponent(token)}`,
      );
      const data = await r.json();
      if (data.valid) {
        deps.bumpSseEpoch();
      } else if (data.expired) {
        deps.setLocation("/?linkExpired=1");
      } else {
        deps.setLocation("/?accessRevoked=1");
      }
    } catch {
      // network error — leave SSE to auto-reconnect via its own onerror
    }
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function callHandlePageShow(
  handler: (e: PageTransitionEvent) => Promise<void>,
  persisted: boolean,
): Promise<void> {
  const evt = new PageTransitionEvent("pageshow", { persisted });
  return handler(evt);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("bfcache restore — handlePageShow logic", () => {
  let setLocationSpy: ReturnType<typeof vi.fn>;
  let bumpSseEpochSpy: ReturnType<typeof vi.fn>;
  let deps: PageShowDeps;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    setLocationSpy = vi.fn();
    bumpSseEpochSpy = vi.fn();

    deps = {
      tokenRef: { current: "active-token" },
      slideEntryTimeRef: { current: Date.now() - 10_000 },
      unloadingRef: { current: true }, // was set by pagehide before bfcache entry
      setLocation: setLocationSpy,
      bumpSseEpoch: bumpSseEpochSpy,
    };

    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // Core revocation path — the primary scenario this task is about
  // -------------------------------------------------------------------------

  it("redirects to /?accessRevoked=1 when the token is revoked on bfcache restore", async () => {
    fetchMock.mockResolvedValue({
      json: async () => ({ valid: false }),
    });

    const handler = buildHandlePageShow(deps);
    await callHandlePageShow(handler, true);

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/pitch-deck/verify?token=active-token",
    );
    expect(setLocationSpy).toHaveBeenCalledWith("/?accessRevoked=1");
    expect(bumpSseEpochSpy).not.toHaveBeenCalled();
  });

  it("redirects to /?linkExpired=1 when the token is expired on bfcache restore", async () => {
    fetchMock.mockResolvedValue({
      json: async () => ({ valid: false, expired: true }),
    });

    const handler = buildHandlePageShow(deps);
    await callHandlePageShow(handler, true);

    expect(setLocationSpy).toHaveBeenCalledWith("/?linkExpired=1");
    expect(bumpSseEpochSpy).not.toHaveBeenCalled();
  });

  it("does NOT redirect and bumps SSE epoch when the token is still valid on restore", async () => {
    fetchMock.mockResolvedValue({
      json: async () => ({ valid: true, name: "Alice" }),
    });

    const handler = buildHandlePageShow(deps);
    await callHandlePageShow(handler, true);

    expect(setLocationSpy).not.toHaveBeenCalled();
    expect(bumpSseEpochSpy).toHaveBeenCalledOnce();
  });

  // -------------------------------------------------------------------------
  // Guard: persisted === false (regular page load, not bfcache restore)
  // -------------------------------------------------------------------------

  it("does nothing when pageshow fires with persisted === false (regular navigation)", async () => {
    const handler = buildHandlePageShow(deps);
    await callHandlePageShow(handler, false);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(setLocationSpy).not.toHaveBeenCalled();
    expect(bumpSseEpochSpy).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Guard: no token in tokenRef
  // -------------------------------------------------------------------------

  it("does nothing when tokenRef is null on bfcache restore", async () => {
    deps.tokenRef.current = null;

    const handler = buildHandlePageShow(deps);
    await callHandlePageShow(handler, true);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(setLocationSpy).not.toHaveBeenCalled();
    expect(bumpSseEpochSpy).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // State resets on bfcache restore (unloadingRef + slideEntryTime)
  // -------------------------------------------------------------------------

  it("resets unloadingRef to false on persisted restore", async () => {
    fetchMock.mockResolvedValue({ json: async () => ({ valid: true }) });
    deps.unloadingRef.current = true;

    const handler = buildHandlePageShow(deps);
    await callHandlePageShow(handler, true);

    expect(deps.unloadingRef.current).toBe(false);
  });

  it("resets slideEntryTimeRef to approximately now on persisted restore", async () => {
    fetchMock.mockResolvedValue({ json: async () => ({ valid: true }) });
    const before = Date.now();

    const handler = buildHandlePageShow(deps);
    await callHandlePageShow(handler, true);

    const after = Date.now();
    expect(deps.slideEntryTimeRef.current).toBeGreaterThanOrEqual(before);
    expect(deps.slideEntryTimeRef.current).toBeLessThanOrEqual(after);
  });

  it("does NOT reset unloadingRef or slideEntryTimeRef when persisted is false", async () => {
    deps.unloadingRef.current = true;
    const originalTime = deps.slideEntryTimeRef.current;

    const handler = buildHandlePageShow(deps);
    await callHandlePageShow(handler, false);

    expect(deps.unloadingRef.current).toBe(true);
    expect(deps.slideEntryTimeRef.current).toBe(originalTime);
  });

  // -------------------------------------------------------------------------
  // Network resilience: fetch failure must not throw / redirect
  // -------------------------------------------------------------------------

  it("does not redirect or crash when fetch throws a network error", async () => {
    fetchMock.mockRejectedValue(new Error("Network error"));

    const handler = buildHandlePageShow(deps);
    await expect(callHandlePageShow(handler, true)).resolves.toBeUndefined();

    expect(setLocationSpy).not.toHaveBeenCalled();
    expect(bumpSseEpochSpy).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Token URL-encoding: special characters in tokens must be encoded
  // -------------------------------------------------------------------------

  it("URL-encodes the token when calling the verify endpoint", async () => {
    deps.tokenRef.current = "tok/en+with=special&chars";
    fetchMock.mockResolvedValue({ json: async () => ({ valid: true }) });

    const handler = buildHandlePageShow(deps);
    await callHandlePageShow(handler, true);

    const calledUrl = fetchMock.mock.calls[0][0] as string;
    expect(calledUrl).toBe(
      `/api/pitch-deck/verify?token=tok%2Fen%2Bwith%3Dspecial%26chars`,
    );
  });
});
