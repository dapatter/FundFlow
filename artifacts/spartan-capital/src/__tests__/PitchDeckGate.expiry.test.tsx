/**
 * Tests for PitchDeckGate — token auto-verify redirect on expiry.
 *
 * When the page loads with a ?token= query param, PitchDeckGate immediately
 * calls GET /api/pitch-deck/verify.  The contract:
 *
 *   { valid: true }               → unlock the deck (no redirect)
 *   { valid: false, expired: true } → redirect to /?linkExpired=1
 *   { valid: false }               → stay on page (show gate form; token is
 *                                     revoked/invalid but not expired)
 *   no token in URL               → no fetch, no redirect
 *
 * These tests confirm the redirect half of the contract — the rendering-side
 * tests for the expired-link banner on the Home page live in Home.banner.test.tsx.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import React from "react";

// ---------------------------------------------------------------------------
// Module-level mocks — must be registered before any imports are resolved.
// ---------------------------------------------------------------------------

vi.mock("wouter", () => ({
  useLocation: vi.fn(() => ["/", vi.fn()]),
  Link: ({ children, href }: { children: React.ReactNode; href: string }) =>
    React.createElement("a", { href }, children),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

// useMutation requires a QueryClientProvider; override the hooks so
// PitchDeckGate renders without needing a React Query context in tests.
vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return {
    ...actual,
    useMutation: () => ({
      mutate: vi.fn(),
      isPending: false,
    }),
    useQuery: () => ({
      data: undefined,
      isPending: false,
    }),
  };
});

// ---------------------------------------------------------------------------
// Imports (after mock registration)
// ---------------------------------------------------------------------------

import { useLocation } from "wouter";
import PitchDeckGate from "@/components/PitchDeckGate";

const mockUseLocation = useLocation as ReturnType<typeof vi.fn>;

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("PitchDeckGate — token auto-verify on page load", () => {
  let setLocationSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    setLocationSpy = vi.fn();
    mockUseLocation.mockReturnValue(["/", setLocationSpy]);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // Primary path: expired token → redirect to /?linkExpired=1
  // -------------------------------------------------------------------------

  it("redirects to /?linkExpired=1 when the API returns { valid: false, expired: true }", async () => {
    vi.stubGlobal("location", {
      search: "?token=expired-token-abc",
      href: "/",
      pathname: "/",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: () => Promise.resolve({ valid: false, expired: true }),
      }),
    );

    await act(async () => {
      render(<PitchDeckGate />);
    });

    await waitFor(() => {
      expect(setLocationSpy).toHaveBeenCalledWith("/?linkExpired=1");
    });
  });

  // -------------------------------------------------------------------------
  // Control: valid token → unlock, no redirect
  // -------------------------------------------------------------------------

  it("does NOT redirect when the API returns { valid: true }", async () => {
    vi.stubGlobal("location", {
      search: "?token=valid-token-xyz",
      href: "/",
      pathname: "/",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: () => Promise.resolve({ valid: true }),
      }),
    );

    await act(async () => {
      render(<PitchDeckGate />);
    });

    // Give the async verify time to settle.
    await new Promise((r) => setTimeout(r, 50));

    expect(setLocationSpy).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Guard: revoked/invalid token (valid: false, no expired flag) → no redirect
  // -------------------------------------------------------------------------

  it("does NOT redirect to /?linkExpired=1 when the API returns { valid: false } without expired flag", async () => {
    vi.stubGlobal("location", {
      search: "?token=revoked-token",
      href: "/",
      pathname: "/",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: () => Promise.resolve({ valid: false, expired: false }),
      }),
    );

    await act(async () => {
      render(<PitchDeckGate />);
    });

    await new Promise((r) => setTimeout(r, 50));

    expect(setLocationSpy).not.toHaveBeenCalledWith("/?linkExpired=1");
  });

  // -------------------------------------------------------------------------
  // Pending-state guard: "Access Granted" must NOT flash while verify is slow
  // -------------------------------------------------------------------------

  it("does NOT show 'Access Granted' while the auto-verify fetch is still in-flight", async () => {
    vi.stubGlobal("location", {
      search: "?token=slow-token-123",
      href: "/",
      pathname: "/",
    });

    // A promise that never resolves simulates a slow network response.
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));

    await act(async () => {
      render(<PitchDeckGate />);
    });

    // While the verify is still pending, the unlocked "Access Granted" view
    // must NOT be rendered — gated content should stay hidden until the server
    // confirms the token is valid.
    expect(screen.queryByText(/access granted/i)).toBeNull();
  });

  // -------------------------------------------------------------------------
  // Guard: no token in URL → no fetch, no redirect
  // -------------------------------------------------------------------------

  it("does not call fetch or redirect when no ?token param is present", async () => {
    vi.stubGlobal("location", {
      search: "",
      href: "/",
      pathname: "/",
    });
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    await act(async () => {
      render(<PitchDeckGate />);
    });

    await new Promise((r) => setTimeout(r, 50));

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setLocationSpy).not.toHaveBeenCalled();
  });
});
