/**
 * Component integration tests for the SSE revoke path in PitchDeck.tsx.
 *
 * These tests render the ACTUAL PitchDeck component with a mocked EventSource
 * so that the genuine SSE event-listener wiring is exercised.  Unlike
 * manually inspecting the source, these tests will catch regressions such as:
 *   - The "revoked" addEventListener call being removed or renamed.
 *   - The listener closing the stream but forgetting to redirect.
 *   - The onerror handler failing to redirect when the token is invalid.
 *   - A missed dependency in the SSE useEffect causing stale closures.
 *
 * Pattern mirrors bfcache-revocation-component.test.tsx.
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
// Helpers (identical to bfcache-revocation-component.test.tsx)
// ---------------------------------------------------------------------------

/**
 * Returns a fetch mock where:
 *   - The first /verify call (component mount) returns { valid: true }.
 *   - All subsequent /verify calls return `subsequentPayload`.
 *   - All /view calls return { ok: true } silently.
 */
function makeFetchMock(subsequentPayload: object) {
  let verifyCount = 0;
  return vi.fn().mockImplementation(function (url: string) {
    if (url.includes("/api/pitch-deck/verify")) {
      verifyCount++;
      const body =
        verifyCount === 1
          ? { valid: true, name: "Alice" }
          : subsequentPayload;
      return Promise.resolve({ json: () => Promise.resolve(body) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
  });
}

/**
 * Creates a constructor-compatible EventSource mock.
 * Uses a regular function (not arrow) so `new MockES(...)` works.
 *
 * Returns:
 *   MockES   — the constructable mock class
 *   instances — array of every constructed instance (in order)
 */
function makeESMock() {
  const instances: {
    addEventListener: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
    onerror: ((e?: Event) => void) | null;
  }[] = [];

  const MockES = vi.fn(function MockEventSource(
    this: (typeof instances)[number]
  ) {
    this.addEventListener = vi.fn();
    this.close = vi.fn();
    this.onerror = null;
    instances.push(this);
  });

  return { MockES, instances };
}

/**
 * Extracts the callback registered for `eventName` on an ES instance.
 * Throws if no matching listener is found (assertion helper).
 */
function getESListener(
  instance: ReturnType<typeof makeESMock>["instances"][number],
  eventName: string
): (...args: unknown[]) => void {
  const call = (instance.addEventListener.mock.calls as [string, (...args: unknown[]) => void][]).find(
    ([name]) => name === eventName
  );
  if (!call) {
    throw new Error(
      `No addEventListener("${eventName}", ...) call found on EventSource instance.`
    );
  }
  return call[1];
}

// ---------------------------------------------------------------------------
// Shared render helper
// ---------------------------------------------------------------------------

async function renderAndWaitForAuth(
  fetchMock: ReturnType<typeof vi.fn>,
  esMock: ReturnType<typeof makeESMock>
) {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("EventSource", esMock.MockES);

  render(<PitchDeck />);

  // Wait for the loading spinner to disappear → authState="verified"
  await waitFor(() => {
    expect(screen.queryByText(/verifying access/i)).toBeNull();
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("PitchDeck component — SSE revoke event wiring", () => {
  let setLocationSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    setLocationSpy = vi.fn();
    mockUseLocation.mockReturnValue(["/pitch-deck", setLocationSpy]);
    mockUseSearch.mockReturnValue("?token=test-token");

    // Suppress sendBeacon errors from the visibility-tracking useEffect.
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
  // Primary path: admin broadcasts "revoked" over SSE
  // -------------------------------------------------------------------------

  it("redirects to /?accessRevoked=1 and closes the stream when SSE fires 'revoked'", async () => {
    const fetchMock = makeFetchMock({ valid: true, name: "Alice" });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    // At least one EventSource must have been created after auth.
    expect(esMock.instances.length).toBeGreaterThan(0);
    const esInstance = esMock.instances[esMock.instances.length - 1];

    // Locate the "revoked" listener wired up by PitchDeck.
    const revokedHandler = getESListener(esInstance, "revoked");

    // Simulate the server broadcasting a "revoked" SSE event.
    await act(async () => {
      revokedHandler(new Event("revoked"));
    });

    // Component must redirect immediately — no extra verify call needed.
    expect(setLocationSpy).toHaveBeenCalledWith("/?accessRevoked=1");

    // The EventSource stream must be closed so no further events arrive.
    expect(esInstance.close).toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // "revoked" must not fire if no EventSource was opened (loading guard)
  // -------------------------------------------------------------------------

  it("does not open an EventSource while still loading (authState='loading')", () => {
    // Block the initial verify so the component stays in "loading".
    const fetchMock = vi.fn().mockImplementation(() => new Promise(() => {}));
    const esMock = makeESMock();

    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("EventSource", esMock.MockES);

    render(<PitchDeck />);

    // The spinner must be visible.
    expect(screen.getByText(/verifying access/i)).toBeTruthy();

    // No EventSource should have been created while still loading.
    expect(esMock.instances.length).toBe(0);
  });

  // -------------------------------------------------------------------------
  // onerror fallback: token is now invalid → same redirect as "revoked"
  // -------------------------------------------------------------------------

  it("redirects to /?accessRevoked=1 via onerror when the re-verify returns invalid", async () => {
    // First verify: valid. Subsequent (onerror re-verify): invalid.
    const fetchMock = makeFetchMock({ valid: false });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    const esInstance = esMock.instances[esMock.instances.length - 1];

    // Simulate an SSE connection error (e.g. server restart after revocation).
    await act(async () => {
      if (esInstance.onerror) esInstance.onerror(new Event("error"));
    });

    await waitFor(() => {
      expect(setLocationSpy).toHaveBeenCalledWith("/?accessRevoked=1");
    });
  });

  // -------------------------------------------------------------------------
  // onerror fallback: token is expired → linkExpired redirect
  // -------------------------------------------------------------------------

  it("redirects to /?linkExpired=1 via onerror when the re-verify returns expired", async () => {
    const fetchMock = makeFetchMock({ valid: false, expired: true });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    const esInstance = esMock.instances[esMock.instances.length - 1];

    await act(async () => {
      if (esInstance.onerror) esInstance.onerror(new Event("error"));
    });

    await waitFor(() => {
      expect(setLocationSpy).toHaveBeenCalledWith("/?linkExpired=1");
    });
  });

  // -------------------------------------------------------------------------
  // Guard: onerror with a still-valid token must NOT redirect
  // -------------------------------------------------------------------------

  it("does NOT redirect via onerror when the re-verify confirms the token is still valid", async () => {
    // Both the mount verify and the onerror re-verify return valid.
    const fetchMock = makeFetchMock({ valid: true, name: "Alice" });
    const esMock = makeESMock();

    await renderAndWaitForAuth(fetchMock, esMock);

    const esInstance = esMock.instances[esMock.instances.length - 1];

    await act(async () => {
      if (esInstance.onerror) esInstance.onerror(new Event("error"));
    });

    // Allow async re-verify to settle.
    await new Promise((r) => setTimeout(r, 50));

    expect(setLocationSpy).not.toHaveBeenCalled();
  });
});
