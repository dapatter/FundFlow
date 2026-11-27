/**
 * Component integration tests for the SSE onerror fallback path in PitchDeck.tsx.
 *
 * The SSE onerror handler (around line 712–727) is the last safety net when
 * a "revoked" SSE event is missed during a network blip.  It calls /verify
 * and, if the token is no longer valid, redirects the investor away.
 *
 * A silent regression here would allow an investor whose link expired (or was
 * revoked) mid-session to keep viewing the deck until the tab is closed.
 *
 * Tests:
 *  1. onerror + expired → redirect to /?linkExpired=1
 *  2. onerror + revoked (not expired) → redirect to /?accessRevoked=1
 *  3. onerror + still valid → NO redirect (control case)
 *  4. revoked event → immediate redirect to /?accessRevoked=1
 *  5. revoked event → EventSource is closed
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
 *   - All subsequent /verify calls return `onerrorPayload`.
 *   - All /view calls return { ok: true } silently.
 */
function makeFetchMock(onerrorPayload: object) {
  let verifyCount = 0;
  return vi.fn().mockImplementation(function (url: string) {
    if (url.includes("/api/pitch-deck/verify")) {
      verifyCount++;
      const body =
        verifyCount === 1 ? { valid: true, name: "Alice" } : onerrorPayload;
      return Promise.resolve({ json: () => Promise.resolve(body) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
  });
}

/**
 * Creates a constructor-compatible EventSource mock.
 * Uses a regular function (not arrow) so `new MockES(...)` works.
 *
 * Exposes `instances` so tests can access the active instance and trigger
 * its `onerror` handler.
 */
function makeESMock() {
  const instances: {
    addEventListener: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
    onerror: ((...args: unknown[]) => unknown) | null;
    listeners: Map<string, EventListener>;
  }[] = [];

  const MockES = vi.fn(function MockEventSource(
    this: (typeof instances)[number],
  ) {
    this.listeners = new Map();
    this.addEventListener = vi.fn((event: string, listener: EventListener) => {
      this.listeners.set(event, listener);
    });
    this.close = vi.fn();
    this.onerror = null;
    instances.push(this);
  });

  return { MockES, instances };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("PitchDeck component — SSE onerror expired-link redirect", () => {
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

  async function renderAndWaitForAuth(
    fetchMock: ReturnType<typeof vi.fn>,
    esMock: ReturnType<typeof makeESMock>,
  ) {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("EventSource", esMock.MockES);

    render(<PitchDeck />);

    // Loading spinner is shown while authState="loading"; disappears once the
    // initial verify resolves and authState="verified".
    await waitFor(() => {
      expect(screen.queryByText(/verifying access/i)).toBeNull();
    });
  }

  // -------------------------------------------------------------------------
  // Primary fast path: the server emits a revoked event.
  // -------------------------------------------------------------------------

  it("redirects to /?accessRevoked=1 when the EventSource revoked event fires", async () => {
    const fetchMock = makeFetchMock({ valid: true, name: "Alice" });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    const es = esMock.instances[esMock.instances.length - 1];
    const revokedListener = es.listeners.get("revoked");
    expect(revokedListener).toBeTypeOf("function");

    act(() => {
      revokedListener!(new Event("revoked"));
    });

    expect(setLocationSpy).toHaveBeenCalledWith("/?accessRevoked=1");
  });

  it("closes the EventSource when the revoked event fires", async () => {
    const fetchMock = makeFetchMock({ valid: true, name: "Alice" });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    const es = esMock.instances[esMock.instances.length - 1];
    const revokedListener = es.listeners.get("revoked");
    expect(revokedListener).toBeTypeOf("function");

    act(() => {
      revokedListener!(new Event("revoked"));
    });

    expect(es.close).toHaveBeenCalledTimes(1);
  });

  // -------------------------------------------------------------------------
  // Primary path: link has expired — onerror must redirect to /?linkExpired=1
  // -------------------------------------------------------------------------

  it("redirects to /?linkExpired=1 when onerror fires and verify returns { valid: false, expired: true }", async () => {
    const fetchMock = makeFetchMock({ valid: false, expired: true });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    // There must be at least one EventSource instance after auth completes.
    expect(esMock.instances.length).toBeGreaterThan(0);
    const es = esMock.instances[esMock.instances.length - 1];

    // The SSE useEffect assigns es.onerror after the EventSource is created.
    expect(es.onerror).toBeTypeOf("function");

    // Trigger the onerror handler (simulates a failed SSE connection).
    await act(async () => {
      await (es.onerror as () => Promise<void>)();
    });

    await waitFor(() => {
      expect(setLocationSpy).toHaveBeenCalledWith("/?linkExpired=1");
    });
  });

  // -------------------------------------------------------------------------
  // Revoked-token variant: onerror + revoked (not expired)
  // -------------------------------------------------------------------------

  it("redirects to /?accessRevoked=1 when onerror fires and verify returns { valid: false } (not expired)", async () => {
    const fetchMock = makeFetchMock({ valid: false });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    const es = esMock.instances[esMock.instances.length - 1];
    expect(es.onerror).toBeTypeOf("function");

    await act(async () => {
      await (es.onerror as () => Promise<void>)();
    });

    await waitFor(() => {
      expect(setLocationSpy).toHaveBeenCalledWith("/?accessRevoked=1");
    });
  });

  // -------------------------------------------------------------------------
  // Control case: token still valid — onerror must NOT redirect
  // -------------------------------------------------------------------------

  it("does NOT call setLocation when onerror fires but verify returns { valid: true }", async () => {
    const fetchMock = makeFetchMock({ valid: true, name: "Alice" });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    const es = esMock.instances[esMock.instances.length - 1];
    expect(es.onerror).toBeTypeOf("function");

    await act(async () => {
      await (es.onerror as () => Promise<void>)();
    });

    // Allow any async state updates to settle.
    await new Promise((r) => setTimeout(r, 50));

    expect(setLocationSpy).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Network-error case: fetch throws — onerror must NOT redirect and must
  // leave the page intact (the catch block swallows the error silently).
  // -------------------------------------------------------------------------

  it("does NOT call setLocation when the verify fetch throws a network error", async () => {
    // First call (mount) succeeds so auth completes; second call (onerror) throws.
    let verifyCount = 0;
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/api/pitch-deck/verify")) {
        verifyCount++;
        if (verifyCount === 1) {
          return Promise.resolve({ json: () => Promise.resolve({ valid: true, name: "Alice" }) });
        }
        return Promise.reject(new TypeError("Failed to fetch"));
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });

    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    const es = esMock.instances[esMock.instances.length - 1];
    expect(es.onerror).toBeTypeOf("function");

    // Triggering onerror while fetch throws must not crash and must not redirect.
    await act(async () => {
      await (es.onerror as () => Promise<void>)();
    });

    await new Promise((r) => setTimeout(r, 50));

    expect(setLocationSpy).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Verifying-flag reset: after a network error the `verifying` guard must be
  // cleared (via finally) so a subsequent onerror can still redirect when the
  // token is truly expired.
  // -------------------------------------------------------------------------

  it("redirects on the second onerror after the first onerror threw a network error (verifying resets via finally)", async () => {
    // Call sequence:
    //   1st /verify (mount)   → { valid: true }
    //   2nd /verify (onerror1) → network error (throws)
    //   3rd /verify (onerror2) → { valid: false, expired: true }
    let verifyCount = 0;
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/api/pitch-deck/verify")) {
        verifyCount++;
        if (verifyCount === 1) {
          return Promise.resolve({ json: () => Promise.resolve({ valid: true, name: "Alice" }) });
        }
        if (verifyCount === 2) {
          return Promise.reject(new TypeError("Failed to fetch"));
        }
        return Promise.resolve({ json: () => Promise.resolve({ valid: false, expired: true }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });

    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    const es = esMock.instances[esMock.instances.length - 1];
    expect(es.onerror).toBeTypeOf("function");

    // First onerror: fetch throws — should not redirect.
    await act(async () => {
      await (es.onerror as () => Promise<void>)();
    });

    expect(setLocationSpy).not.toHaveBeenCalled();

    // Second onerror: verify returns expired — must redirect because `verifying`
    // was reset to false in the finally block of the first onerror.
    await act(async () => {
      await (es.onerror as () => Promise<void>)();
    });

    await waitFor(() => {
      expect(setLocationSpy).toHaveBeenCalledWith("/?linkExpired=1");
    });
  });
});
