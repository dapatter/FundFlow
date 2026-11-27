/**
 * Unit tests for mobile slide-time tracking deduplication logic.
 *
 * These tests simulate the event sequences produced by iOS Safari and Android
 * Chrome when the user backgrounds the app, restores it, or navigates away.
 * They exercise the handlers that are registered inside the PitchDeck
 * visibility-tracking useEffect to confirm that navigator.sendBeacon is called
 * exactly once per visible period regardless of which events fire and in what
 * order.
 *
 * How to read each test:
 *   - setupHandlers() creates the same refs and handlers as the useEffect.
 *   - setVisibility(state) patches document.visibilityState (jsdom doesn't
 *     update it automatically).
 *   - Events are dispatched in the exact order each browser produces them.
 *   - We assert the sendBeacon spy call count after each sequence.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ---------------------------------------------------------------------------
// Minimal re-implementation of the useEffect's handler logic.
// This mirrors PitchDeck.tsx exactly so changes there should be reflected here.
// ---------------------------------------------------------------------------

type Refs = {
  tokenRef: { current: string | null };
  slideEntryTimeRef: { current: number };
  currentRef: { current: number };
};

type Handlers = {
  handleVisibilityChange: () => void;
  handleBeforeUnload: () => void;
  handlePageHide: () => void;
  handlePageShow: (e: PageTransitionEvent) => void;
  sendBeaconView: () => void;
};

function setupHandlers(
  beaconSpy: ReturnType<typeof vi.fn>,
  refs: Refs,
): Handlers & { unloadingRef: { current: boolean } } {
  const unloadingRef = { current: false };

  const sendBeaconView = () => {
    const token = refs.tokenRef.current;
    if (!token) return;
    const timeSpent = Math.round(
      (Date.now() - refs.slideEntryTimeRef.current) / 1000,
    );
    const body = JSON.stringify({
      token,
      slideIndex: refs.currentRef.current,
      timeSpentSeconds: timeSpent,
    });
    beaconSpy(body);
    refs.slideEntryTimeRef.current = Date.now();
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === "hidden") {
      if (!unloadingRef.current) {
        unloadingRef.current = true;
        sendBeaconView();
      }
    } else {
      unloadingRef.current = false;
      refs.slideEntryTimeRef.current = Date.now();
    }
  };

  const handleBeforeUnload = () => {
    if (document.visibilityState === "hidden") return;
    unloadingRef.current = true;
    sendBeaconView();
  };

  const handlePageHide = () => {
    if (!unloadingRef.current) {
      unloadingRef.current = true;
      sendBeaconView();
    }
  };

  const handlePageShow = (e: PageTransitionEvent) => {
    if (e.persisted) {
      unloadingRef.current = false;
      refs.slideEntryTimeRef.current = Date.now();
    }
  };

  document.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("beforeunload", handleBeforeUnload);
  window.addEventListener("pagehide", handlePageHide);
  window.addEventListener("pageshow", handlePageShow);

  return {
    unloadingRef,
    sendBeaconView,
    handleVisibilityChange,
    handleBeforeUnload,
    handlePageHide,
    handlePageShow,
  };
}

function teardownHandlers(handlers: Handlers) {
  document.removeEventListener(
    "visibilitychange",
    handlers.handleVisibilityChange,
  );
  window.removeEventListener("beforeunload", handlers.handleBeforeUnload);
  window.removeEventListener("pagehide", handlers.handlePageHide);
  window.removeEventListener("pageshow", handlers.handlePageShow);
}

/** Patch jsdom's read-only visibilityState. */
function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
}

/** Dispatch a PageTransitionEvent (pagehide/pageshow). */
function dispatchPageTransition(type: "pagehide" | "pageshow", persisted = false) {
  const evt = new PageTransitionEvent(type, { persisted });
  window.dispatchEvent(evt);
}

// ---------------------------------------------------------------------------

describe("Mobile slide-time tracking deduplication", () => {
  let beaconSpy: ReturnType<typeof vi.fn>;
  let refs: Refs;

  beforeEach(() => {
    beaconSpy = vi.fn();
    refs = {
      tokenRef: { current: "test-token" },
      slideEntryTimeRef: { current: Date.now() },
      currentRef: { current: 2 },
    };
    setVisibility("visible");
  });

  afterEach(() => {
    // Handlers are torn down inside each test after the sequence completes.
  });

  // -------------------------------------------------------------------------
  // Scenario 1 — iOS Safari app-background (most common mobile path)
  //   Order: pagehide → visibilitychange(hidden)
  //   Expected: exactly 1 beacon for the visible period.
  // -------------------------------------------------------------------------
  it("iOS Safari background: pagehide → visibilitychange(hidden) sends exactly one beacon", () => {
    const { unloadingRef, ...handlers } = setupHandlers(beaconSpy, refs);

    setVisibility("hidden");
    dispatchPageTransition("pagehide");
    document.dispatchEvent(new Event("visibilitychange"));

    expect(beaconSpy).toHaveBeenCalledTimes(1);
    expect(unloadingRef.current).toBe(true);

    teardownHandlers(handlers);
  });

  // -------------------------------------------------------------------------
  // Scenario 2 — Android Chrome app-switch
  //   Order: visibilitychange(hidden) → pagehide
  //   Expected: exactly 1 beacon.
  // -------------------------------------------------------------------------
  it("Android Chrome app-switch: visibilitychange(hidden) → pagehide sends exactly one beacon", () => {
    const { unloadingRef, ...handlers } = setupHandlers(beaconSpy, refs);

    setVisibility("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    dispatchPageTransition("pagehide");

    expect(beaconSpy).toHaveBeenCalledTimes(1);
    expect(unloadingRef.current).toBe(true);

    teardownHandlers(handlers);
  });

  // -------------------------------------------------------------------------
  // Scenario 3 — Desktop tab close
  //   Order: beforeunload → visibilitychange(hidden)
  //   Expected: exactly 1 beacon (beforeunload fires; visibilitychange skipped).
  // -------------------------------------------------------------------------
  it("Desktop tab close: beforeunload → visibilitychange(hidden) sends exactly one beacon", () => {
    const { unloadingRef, ...handlers } = setupHandlers(beaconSpy, refs);

    window.dispatchEvent(new Event("beforeunload"));
    setVisibility("hidden");
    document.dispatchEvent(new Event("visibilitychange"));

    expect(beaconSpy).toHaveBeenCalledTimes(1);
    expect(unloadingRef.current).toBe(true);

    teardownHandlers(handlers);
  });

  // -------------------------------------------------------------------------
  // Scenario 4 — Desktop: tab already hidden when beforeunload fires
  //   (user backgrounds app, then closes via task manager)
  //   visibilitychange(hidden) already fired first; beforeunload should skip.
  //   Expected: exactly 1 beacon total.
  // -------------------------------------------------------------------------
  it("Tab already hidden when beforeunload fires: does not send a second beacon", () => {
    const handlers = setupHandlers(beaconSpy, refs);

    setVisibility("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("beforeunload"));

    expect(beaconSpy).toHaveBeenCalledTimes(1);

    teardownHandlers(handlers);
  });

  // -------------------------------------------------------------------------
  // Scenario 5 — Background then foreground then background again
  //   Expected: 2 beacons — one per visible period.
  // -------------------------------------------------------------------------
  it("Background → foreground → background records two separate visible periods", () => {
    const handlers = setupHandlers(beaconSpy, refs);

    setVisibility("hidden");
    dispatchPageTransition("pagehide");

    setVisibility("visible");
    document.dispatchEvent(new Event("visibilitychange"));

    setVisibility("hidden");
    dispatchPageTransition("pagehide");
    document.dispatchEvent(new Event("visibilitychange"));

    expect(beaconSpy).toHaveBeenCalledTimes(2);

    teardownHandlers(handlers);
  });

  // -------------------------------------------------------------------------
  // Scenario 6 — bfcache restore (swipe-back on iOS/Android)
  //   pageshow with e.persisted === true should reset the dedup flag so the
  //   next background can send a beacon, and reset the slide entry timer.
  //   Expected: beacon sent on the second background (after restore).
  // -------------------------------------------------------------------------
  it("bfcache restore (pageshow persisted) resets flag so next background beacons correctly", () => {
    const { unloadingRef, ...handlers } = setupHandlers(beaconSpy, refs);

    setVisibility("hidden");
    dispatchPageTransition("pagehide");
    expect(beaconSpy).toHaveBeenCalledTimes(1);
    expect(unloadingRef.current).toBe(true);

    setVisibility("visible");
    dispatchPageTransition("pageshow", true);
    expect(unloadingRef.current).toBe(false);

    setVisibility("hidden");
    dispatchPageTransition("pagehide");
    expect(beaconSpy).toHaveBeenCalledTimes(2);

    teardownHandlers(handlers);
  });

  // -------------------------------------------------------------------------
  // Scenario 7 — No token: no beacon is ever sent
  // -------------------------------------------------------------------------
  it("No token: beacon is never sent", () => {
    refs.tokenRef.current = null;
    const handlers = setupHandlers(beaconSpy, refs);

    setVisibility("hidden");
    dispatchPageTransition("pagehide");
    document.dispatchEvent(new Event("visibilitychange"));

    expect(beaconSpy).not.toHaveBeenCalled();

    teardownHandlers(handlers);
  });

  // -------------------------------------------------------------------------
  // Scenario 8 — Foreground restore without bfcache (normal tab switch)
  //   visibilitychange(visible) should reset the flag without pageshow.
  // -------------------------------------------------------------------------
  it("Normal tab restore via visibilitychange(visible) resets dedup flag", () => {
    const { unloadingRef, ...handlers } = setupHandlers(beaconSpy, refs);

    setVisibility("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(unloadingRef.current).toBe(true);

    setVisibility("visible");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(unloadingRef.current).toBe(false);

    setVisibility("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(beaconSpy).toHaveBeenCalledTimes(2);

    teardownHandlers(handlers);
  });
});
