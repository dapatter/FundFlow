/**
 * Component integration tests for the bfcache re-verify path in PitchDeck.tsx.
 *
 * These tests render the ACTUAL PitchDeck component and dispatch real
 * PageTransitionEvent events on window so that the genuine event-listener
 * wiring is exercised.  Unlike the handler unit tests in
 * bfcache-revocation.test.ts, these tests will catch bugs such as:
 *   - The pageshow listener not being registered at all.
 *   - The listener being registered before authState="verified" (where
 *     tokenRef is still null and no redirect would happen).
 *   - A missed dependency in the useEffect array causing the handler to
 *     close over a stale setLocation or token value.
 *   - The sseEpoch bump on a valid restore failing to trigger SSE reconnect.
 *
 * Manual smoke-test checklist (iOS Safari + Android Chrome)
 * ---------------------------------------------------------
 * Run on a real device to confirm the full stack — bfcache entry, OS process
 * suspension, SSE disconnection, and bfcache restore — all work end-to-end:
 *
 *   1. Open the pitch deck via the share link.  Navigate 2–3 slides (~5 s
 *      each) to confirm normal viewing works.
 *   2. Background the app (home-swipe / app-switcher) for at least 5 s.
 *   3. While backgrounded, admin revokes the token via the admin panel.
 *   4. Swipe back to the browser and tap the pitch-deck tab (bfcache restore).
 *      Expected: immediately redirected to /?accessRevoked=1; deck not shown.
 *
 *   Expired-link variant: let the link expire instead of revoking in step 3.
 *      Expected: redirected to /?linkExpired=1.
 *
 *   Valid-token control: skip step 3 entirely.
 *      Expected: deck resumes normally; no redirect.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import React from "react";

// ---------------------------------------------------------------------------
// Module-level mocks — must be registered before any imports are resolved.
// ---------------------------------------------------------------------------

vi.mock("wouter", () => ({
  useLocation: vi.fn(() => ["/pitch-deck", vi.fn()]),
  useSearch: vi.fn(() => "?token=test-token"),
}));

// Recharts uses ResizeObserver / canvas APIs not available in jsdom.
vi.mock("recharts", () => ({
  BarChart: () => null,
  Bar: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) =>
    React.createElement(React.Fragment, null, children),
  Cell: () => null,
  ReferenceLine: () => null,
}));

// ---------------------------------------------------------------------------
// Imports (after mock registration)
// ---------------------------------------------------------------------------

import { useLocation, useSearch } from "wouter";
import PitchDeck from "@/pages/PitchDeck";

const mockUseLocation = useLocation as ReturnType<typeof vi.fn>;
const mockUseSearch = useSearch as ReturnType<typeof vi.fn>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Returns a fetch mock where:
 *   - The first /verify call (component mount) returns { valid: true }.
 *   - All subsequent /verify calls return `bfcachePayload`.
 *   - All /view calls return { ok: true } silently.
 */
function makeFetchMock(bfcachePayload: object) {
  let verifyCount = 0;
  return vi.fn().mockImplementation(function(url: string) {
    if (url.includes("/api/pitch-deck/verify")) {
      verifyCount++;
      const body = verifyCount === 1
        ? { valid: true, name: "Alice" }
        : bfcachePayload;
      return Promise.resolve({ json: () => Promise.resolve(body) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
  });
}

/**
 * Creates a constructor-compatible EventSource mock.
 * Uses a regular function (not arrow) so `new MockES(...)` works.
 */
function makeESMock() {
  // Track the most-recently-constructed instance for assertions.
  const instances: { addEventListener: ReturnType<typeof vi.fn>; close: ReturnType<typeof vi.fn> }[] = [];

  // Must use a regular function — arrow functions are not constructable.
  const MockES = vi.fn(function MockEventSource(this: { addEventListener: ReturnType<typeof vi.fn>; close: ReturnType<typeof vi.fn>; onerror: null }) {
    this.addEventListener = vi.fn();
    this.close = vi.fn();
    this.onerror = null;
    instances.push(this);
  });

  return { MockES, instances };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("PitchDeck component — bfcache restore event wiring", () => {
  let setLocationSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    setLocationSpy = vi.fn();
    mockUseLocation.mockReturnValue(["/pitch-deck", setLocationSpy]);
    mockUseSearch.mockReturnValue("?token=test-token");

    // Suppress sendBeacon errors from visibility-tracking useEffect.
    Object.defineProperty(navigator, "sendBeacon", {
      value: vi.fn(),
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // Helper: render PitchDeck and wait for initial auth to complete.
  // -------------------------------------------------------------------------

  async function renderAndWaitForAuth(fetchMock: ReturnType<typeof vi.fn>, esMock: ReturnType<typeof makeESMock>) {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("EventSource", esMock.MockES);

    render(<PitchDeck />);

    // The loading spinner text is present while authState="loading",
    // disappears once the initial verify resolves and authState="verified".
    await waitFor(() => {
      expect(screen.queryByText(/verifying access/i)).toBeNull();
    });
  }

  // -------------------------------------------------------------------------
  // Primary path: token revoked while page is in bfcache
  // -------------------------------------------------------------------------

  it("redirects to /?accessRevoked=1 when pageshow(persisted) fires after token is revoked", async () => {
    const fetchMock = makeFetchMock({ valid: false });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    // Simulate bfcache restore — browser fires pageshow with persisted: true.
    await act(async () => {
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    });

    await waitFor(() => {
      expect(setLocationSpy).toHaveBeenCalledWith("/?accessRevoked=1");
    });
  });

  // -------------------------------------------------------------------------
  // Expired-link variant
  // -------------------------------------------------------------------------

  it("redirects to /?linkExpired=1 when pageshow(persisted) fires after token expires", async () => {
    const fetchMock = makeFetchMock({ valid: false, expired: true });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    await act(async () => {
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    });

    await waitFor(() => {
      expect(setLocationSpy).toHaveBeenCalledWith("/?linkExpired=1");
    });
  });

  // -------------------------------------------------------------------------
  // Valid-token control: no redirect, SSE stream re-opened
  // -------------------------------------------------------------------------

  it("does NOT redirect and opens a new SSE connection when token is still valid on restore", async () => {
    const fetchMock = makeFetchMock({ valid: true, name: "Alice" });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    // Count SSE connections after initial mount.
    const sseBefore = esMock.instances.length;

    await act(async () => {
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    });

    // Allow the async verify + React state update to settle.
    await new Promise((r) => setTimeout(r, 50));

    // No redirect for a valid token.
    expect(setLocationSpy).not.toHaveBeenCalled();

    // sseEpoch bump causes the SSE useEffect to rerun → a new EventSource opened.
    expect(esMock.instances.length).toBeGreaterThan(sseBefore);
  });

  // -------------------------------------------------------------------------
  // Guard: persisted=false (regular page load) must NOT trigger re-verify
  // -------------------------------------------------------------------------

  it("does NOT call verify when pageshow fires with persisted=false", async () => {
    const fetchMock = makeFetchMock({ valid: false });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    // Count verify calls after mount.
    const verifyCallsBefore = (fetchMock.mock.calls as [string][])
      .filter(([url]) => url.includes("/verify")).length;

    await act(async () => {
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: false }));
    });

    await new Promise((r) => setTimeout(r, 50));

    const verifyCallsAfter = (fetchMock.mock.calls as [string][])
      .filter(([url]) => url.includes("/verify")).length;

    expect(verifyCallsAfter).toBe(verifyCallsBefore);
    expect(setLocationSpy).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Guard: pageshow while loading (tokenRef still null) must not redirect
  // -------------------------------------------------------------------------

  it("does not redirect if pageshow(persisted) fires before initial auth completes", async () => {
    let resolveInitialVerify!: () => void;
    const blocked = new Promise<void>((res) => { resolveInitialVerify = res; });

    const fetchMock = vi.fn().mockImplementation(function(url: string) {
      if (url.includes("/verify")) {
        return blocked.then(() => ({ json: () => Promise.resolve({ valid: true }) }));
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });

    const { MockES } = makeESMock();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("EventSource", MockES);

    render(<PitchDeck />);

    // Component is still in loading state — tokenRef.current is null.
    expect(screen.getByText(/verifying access/i)).toBeTruthy();

    // Fire pageshow before the initial verify resolves.
    await act(async () => {
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    });

    // Still loading — no redirect yet.
    expect(setLocationSpy).not.toHaveBeenCalled();

    // Unblock the initial verify so the component can finish mounting.
    await act(async () => {
      resolveInitialVerify();
    });

    await waitFor(() => {
      expect(screen.queryByText(/verifying access/i)).toBeNull();
    });

    // No spurious redirect from the pre-auth pageshow.
    expect(setLocationSpy).not.toHaveBeenCalled();
  });
});
