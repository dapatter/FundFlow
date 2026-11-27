import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("wouter", () => {
  const actual = { useSearch: vi.fn(() => ""), useLocation: vi.fn(() => ["/", vi.fn()]) };
  return actual;
});

vi.mock("@/components/HeroSection", () => ({ default: () => <div data-testid="hero" /> }));
vi.mock("@/components/MarketStats", () => ({ default: () => <div data-testid="market-stats" /> }));
vi.mock("@/components/RolloutPhases", () => ({ default: () => <div data-testid="rollout-phases" /> }));
vi.mock("@/components/BusinessModel", () => ({ default: () => <div data-testid="business-model" /> }));
vi.mock("@/components/InvestmentHighlights", () => ({ default: () => <div data-testid="investment-highlights" /> }));
vi.mock("@/components/PadelLeagues", () => ({ default: () => <div data-testid="padel-leagues" /> }));
vi.mock("@/components/CompanyInfo", () => ({ default: () => <div data-testid="company-info" /> }));
vi.mock("@/components/InvestorForm", () => ({ default: () => <div data-testid="investor-form" /> }));
vi.mock("@/components/Footer", () => ({ default: () => <div data-testid="footer" /> }));
vi.mock("@/components/ThemeToggle", () => ({ default: () => <div data-testid="theme-toggle" /> }));
vi.mock("@/components/LanguageSelector", () => ({ default: () => <div data-testid="language-selector" /> }));
vi.mock("@/components/StickyFormCTA", () => ({ default: () => <div data-testid="sticky-cta" /> }));
vi.mock("@/components/StickyNav", () => ({ default: () => <div data-testid="sticky-nav" /> }));
vi.mock("@/components/PitchDeckGate", () => ({ default: () => <div data-testid="pitch-deck-gate" /> }));

import { useSearch, useLocation } from "wouter";
import Home from "@/pages/Home";

const mockUseSearch = useSearch as ReturnType<typeof vi.fn>;
const mockUseLocation = useLocation as ReturnType<typeof vi.fn>;

beforeEach(() => {
  mockUseSearch.mockReturnValue("");
  mockUseLocation.mockReturnValue(["/", vi.fn()]);
});

describe("Home page — revoked-access banner", () => {
  it("shows the red revoked banner when ?accessRevoked=1 is in the URL", async () => {
    mockUseSearch.mockReturnValue("?accessRevoked=1");

    await act(async () => {
      render(<Home />);
    });

    const banner = screen.getByText(/access to the pitch deck has been revoked/i);
    expect(banner).toBeTruthy();

    const wrapper = banner.closest("div.bg-red-700");
    expect(wrapper).toBeTruthy();
  });

  it("does NOT show the revoked banner when the URL has no relevant params", async () => {
    mockUseSearch.mockReturnValue("");

    await act(async () => {
      render(<Home />);
    });

    expect(screen.queryByText(/access to the pitch deck has been revoked/i)).toBeNull();
  });

  it("dismisses the revoked banner when the × button is clicked", async () => {
    mockUseSearch.mockReturnValue("?accessRevoked=1");
    const user = userEvent.setup();

    await act(async () => {
      render(<Home />);
    });

    expect(screen.getByText(/access to the pitch deck has been revoked/i)).toBeTruthy();

    const dismissBtn = screen.getByRole("button", { name: /dismiss/i });
    await user.click(dismissBtn);

    expect(screen.queryByText(/access to the pitch deck has been revoked/i)).toBeNull();
  });

  it("does NOT show the revoked banner when only ?linkExpired=1 is set", async () => {
    mockUseSearch.mockReturnValue("?linkExpired=1");

    await act(async () => {
      render(<Home />);
    });

    expect(screen.queryByText(/access to the pitch deck has been revoked/i)).toBeNull();
  });
});

describe("Home page — expired-link banner", () => {
  it("shows the amber expired banner when ?linkExpired=1 is in the URL", async () => {
    mockUseSearch.mockReturnValue("?linkExpired=1");

    await act(async () => {
      render(<Home />);
    });

    const banner = screen.getByText(/your pitch deck access link has expired/i);
    expect(banner).toBeTruthy();

    const wrapper = banner.closest("div.bg-amber-600");
    expect(wrapper).toBeTruthy();
  });

  it("does NOT show the expired banner when the URL has no relevant params", async () => {
    mockUseSearch.mockReturnValue("");

    await act(async () => {
      render(<Home />);
    });

    expect(screen.queryByText(/your pitch deck access link has expired/i)).toBeNull();
  });

  it("dismisses the expired banner when the × button is clicked", async () => {
    mockUseSearch.mockReturnValue("?linkExpired=1");
    const user = userEvent.setup();

    await act(async () => {
      render(<Home />);
    });

    expect(screen.getByText(/your pitch deck access link has expired/i)).toBeTruthy();

    const dismissBtn = screen.getByRole("button", { name: /dismiss/i });
    await user.click(dismissBtn);

    expect(screen.queryByText(/your pitch deck access link has expired/i)).toBeNull();
  });

  it("does NOT show the expired banner when only ?accessRevoked=1 is set", async () => {
    mockUseSearch.mockReturnValue("?accessRevoked=1");

    await act(async () => {
      render(<Home />);
    });

    expect(screen.queryByText(/your pitch deck access link has expired/i)).toBeNull();
  });
});
