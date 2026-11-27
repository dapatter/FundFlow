/**
 * Tests for PitchDeck — loading/pending state while the initial verify is
 * in-flight.
 *
 * Confirms that:
 *   1. The "Verifying access…" spinner IS shown while the verify fetch is
 *      pending (authState === "loading").
 *   2. The deck slide content is NOT shown while the verify fetch is pending.
 *
 * This guards against a future UI change accidentally rendering gated content
 * to investors whose tokens are expired, if the verify endpoint is slow to
 * respond.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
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
// Tests
// ---------------------------------------------------------------------------

describe("PitchDeck — pending state while verify is in-flight", () => {
  beforeEach(() => {
    mockUseLocation.mockReturnValue(["/pitch-deck", vi.fn()]);
    mockUseSearch.mockReturnValue("?token=test-token");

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
  // Helper: stub global fetch with a promise that never resolves (slow network).
  // -------------------------------------------------------------------------

  function stubSlowFetch() {
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));
    // EventSource is only opened after authState reaches "verified"; stub it
    // so the constructor doesn't throw if a future refactor changes the order.
    vi.stubGlobal(
      "EventSource",
      vi.fn(function MockES(this: {
        addEventListener: ReturnType<typeof vi.fn>;
        close: ReturnType<typeof vi.fn>;
        onerror: null;
      }) {
        this.addEventListener = vi.fn();
        this.close = vi.fn();
        this.onerror = null;
      }),
    );
  }

  // -------------------------------------------------------------------------
  // 1. Spinner is visible while verify is in-flight
  // -------------------------------------------------------------------------

  it("shows the 'Verifying access' spinner while the verify fetch has not resolved", async () => {
    stubSlowFetch();

    await act(async () => {
      render(<PitchDeck />);
    });

    // The loading state renders a spinner and this text; it must be present.
    expect(screen.getByText(/verifying access/i)).toBeTruthy();
  });

  // -------------------------------------------------------------------------
  // 2. Deck slide content is NOT shown while verify is in-flight
  // -------------------------------------------------------------------------

  it("does NOT show deck slide content while the verify fetch has not resolved", async () => {
    stubSlowFetch();

    await act(async () => {
      render(<PitchDeck />);
    });

    // TitleSlide (slide 0) contains "VTNAM Sports" — a reliable marker for
    // rendered deck content.  It must be absent until authState = "verified".
    expect(screen.queryByText(/VTNAM Sports/i)).toBeNull();
  });
});
