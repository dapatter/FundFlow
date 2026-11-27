import { useEffect, useState } from "react";
import { useSearch, useLocation } from "wouter";
import HeroSection from "@/components/HeroSection";
import MarketStats from "@/components/MarketStats";

import RolloutPhases from "@/components/RolloutPhases";
import BusinessModel from "@/components/BusinessModel";
import InvestmentHighlights from "@/components/InvestmentHighlights";
import PadelLeagues from "@/components/PadelLeagues";
import CompanyInfo from "@/components/CompanyInfo";
import InvestorForm from "@/components/InvestorForm";
import Footer from "@/components/Footer";
import ThemeToggle from "@/components/ThemeToggle";
import LanguageSelector from "@/components/LanguageSelector";
import StickyFormCTA from "@/components/StickyFormCTA";
import StickyNav from "@/components/StickyNav";
import PitchDeckGate from "@/components/PitchDeckGate";

export default function Home() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const [showExpiredBanner, setShowExpiredBanner] = useState(false);
  const [showRevokedBanner, setShowRevokedBanner] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(search);
    if (params.get("linkExpired") === "1") {
      setShowExpiredBanner(true);
      setLocation("/", { replace: true });
    } else if (params.get("accessRevoked") === "1") {
      setShowRevokedBanner(true);
      setLocation("/", { replace: true });
    }
  }, [search, setLocation]);

  return (
    <div className="min-h-screen bg-background">
      {showExpiredBanner && (
        <div className="fixed top-0 left-0 right-0 z-[100] bg-amber-600 text-white px-4 py-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-medium">
              Your pitch deck access link has expired. Please request a new link or contact{" "}
              <a href="mailto:contact@spartancapital.com.au" className="underline font-bold">contact@spartancapital.com.au</a>{" "}
              for continued access.
            </span>
          </div>
          <button
            onClick={() => setShowExpiredBanner(false)}
            className="ml-4 p-1 rounded hover:bg-amber-700 transition-colors shrink-0"
            aria-label="Dismiss"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
      {showRevokedBanner && (
        <div className="fixed top-0 left-0 right-0 z-[100] bg-red-700 text-white px-4 py-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
            <span className="text-sm font-medium">
              Your access to the pitch deck has been revoked. Please contact{" "}
              <a href="mailto:contact@spartancapital.com.au" className="underline font-bold">contact@spartancapital.com.au</a>{" "}
              if you believe this is an error.
            </span>
          </div>
          <button
            onClick={() => setShowRevokedBanner(false)}
            className="ml-4 p-1 rounded hover:bg-red-800 transition-colors shrink-0"
            aria-label="Dismiss"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
      <div className="fixed top-4 right-4 z-50 flex items-center gap-4">
        <LanguageSelector />
        <ThemeToggle />
      </div>
      <StickyNav />
      <StickyFormCTA />
      <HeroSection />
      <section className="py-16 bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-8 items-start">
            <div>
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
                Full Investor <span className="text-emerald-400">Pitch Deck</span>
              </h2>
              <p className="text-gray-400 leading-relaxed mb-4">
                Our interactive pitch deck covers full financial projections, 3-year P&L, 
                CapEx breakdown, 5-phase rollout strategy, and investment terms.
              </p>
              <ul className="space-y-2 text-gray-400 text-sm">
                {[
                  "10 slides covering all key investment metrics",
                  "Full CapEx breakdown and use of funds",
                  "3-year financial projections and detailed P&L",
                  "Investment terms, equity structure, and exit strategy",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="text-emerald-400 text-xs">✓</span> {item}
                  </li>
                ))}
              </ul>
            </div>
            <PitchDeckGate />
          </div>
        </div>
      </section>
      <MarketStats />
      <RolloutPhases />
      <BusinessModel />
      <InvestmentHighlights />
      <InvestorForm />
      <CompanyInfo />
      <PadelLeagues />
      <Footer />
    </div>
  );
}
