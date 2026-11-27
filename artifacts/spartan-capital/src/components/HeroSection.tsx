import { Button } from "@/components/ui/button";
import { ArrowRight, TrendingUp, Users, Globe, DollarSign, Clock } from "lucide-react";
const dragonImage = "/dragon-hero.png";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import type { InvestorEnquiry } from "@workspace/db";
import SocialShare from "@/components/SocialShare";

export default function HeroSection() {
  const { t } = useTranslation();

  const { data: countData } = useQuery<{ count: number }>({
    queryKey: ["/api/investor-enquiries/count"],
    queryFn: async () => {
      const response = await fetch("/api/investor-enquiries/count");
      if (!response.ok) return { count: 0 };
      return response.json();
    },
    refetchInterval: 30000,
  });

  const baseCount = 38;
  const investorCount = baseCount + (countData?.count || 0);
  const spotsRemaining = Math.max(0, 50 - investorCount);

  const handleExpressInterest = () => {
    const formSection = document.getElementById("investor-form");
    formSection?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img
          src={dragonImage}
          alt="VTNAM Sports Padel Tennis"
          className="w-full h-full object-cover object-center"
          style={{ filter: "saturate(1.3) contrast(1.1)" }}
        />
      </div>

      {/* Cinematic overlay — strong on left for readability, open on right for dragon */}
      <div
        className="absolute inset-0 z-10"
        style={{
          background:
            "linear-gradient(105deg, rgba(2,6,23,0.96) 0%, rgba(2,6,23,0.80) 45%, rgba(2,6,23,0.18) 100%)",
        }}
      />

      {/* Radial depth vignette */}
      <div
        className="absolute inset-0 z-10"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 70% 50%, transparent 0%, rgba(2,6,23,0.25) 65%, rgba(2,6,23,0.70) 100%)",
        }}
      />

      {/* Bottom fade */}
      <div
        className="absolute inset-0 z-10"
        style={{
          background: "linear-gradient(to top, rgba(2,6,23,1) 0%, transparent 35%)",
        }}
      />

      {/* Emerald brand glow — bottom-left */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 50% 35% at 10% 90%, rgba(52,211,153,0.14) 0%, transparent 70%)",
        }}
      />

      {/* Shimmer particles */}
      <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
        {[
          { top: "15%", left: "10%", size: 3, delay: "0s",   dur: "4s"   },
          { top: "28%", left: "80%", size: 2, delay: "1.2s", dur: "5s"   },
          { top: "60%", left: "5%",  size: 2, delay: "2s",   dur: "6s"   },
          { top: "72%", left: "88%", size: 3, delay: "0.5s", dur: "4.5s" },
          { top: "45%", left: "55%", size: 2, delay: "3s",   dur: "5.5s" },
        ].map((p, i) => (
          <span
            key={i}
            style={{
              position: "absolute",
              top: p.top,
              left: p.left,
              width: p.size,
              height: p.size,
              borderRadius: "50%",
              background: "rgba(52,211,153,0.9)",
              boxShadow: "0 0 6px 2px rgba(52,211,153,0.6)",
              animation: `heroPulse ${p.dur} ${p.delay} ease-in-out infinite`,
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes heroPulse {
          0%, 100% { opacity: 0.1; transform: scale(1); }
          50%       { opacity: 0.9; transform: scale(1.6); }
        }
      `}</style>

      {/* ── SPLIT LAYOUT ── */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-6 lg:px-12 pt-20 pb-16">
        <div className="flex flex-col lg:flex-row items-center min-h-[calc(100vh-80px)] gap-12 lg:gap-16">

          {/* ─── LEFT: Copy ─── */}
          <div className="flex-1 text-center lg:text-left">

            {/* Live badge */}
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/25 rounded-full px-4 py-1.5 mb-8">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 text-xs font-semibold tracking-widest uppercase">
                Capital Raise — Open Now
              </span>
            </div>

            {/* Brand line */}
            <div className="flex items-center gap-3 mb-5 justify-center lg:justify-start">
              <div className="h-px w-10 bg-emerald-500 shrink-0" />
              <span className="text-[11px] font-bold tracking-[0.2em] text-emerald-400 uppercase">
                Spartan Capital Management · AFSL 514394
              </span>
            </div>

            <h1
              className="text-5xl md:text-6xl lg:text-7xl font-black leading-tight text-white mb-3 tracking-tight"
              style={{ textShadow: "0 4px 24px rgba(0,0,0,0.7)" }}
            >
              {t("hero.companyName")}
            </h1>

            <p className="text-2xl lg:text-3xl font-light text-emerald-400 mb-5 tracking-wide">
              Padel Tennis · Vietnam
            </p>

            <p className="text-slate-300 text-base lg:text-lg max-w-lg mx-auto lg:mx-0 mb-8 leading-relaxed">
              {t("hero.facilitiesDescription")}
            </p>

            {/* Social proof */}
            <div className="flex flex-col sm:flex-row items-center lg:items-center gap-3 mb-8 justify-center lg:justify-start flex-wrap">
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-5 py-2.5 flex items-center gap-2.5">
                <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-white text-sm font-semibold">
                  <span className="font-mono font-bold text-base text-emerald-400">{investorCount}</span>{" "}
                  investors expressed interest
                </span>
              </div>
              {spotsRemaining > 0 && spotsRemaining <= 20 && (
                <div className="bg-amber-500/15 border border-amber-500/30 rounded-full px-5 py-2.5 flex items-center gap-2.5 animate-pulse">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-white text-sm font-semibold">
                    Only <span className="font-mono font-bold text-amber-400">{spotsRemaining}</span> spots left
                  </span>
                </div>
              )}
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center lg:items-start gap-4 mb-6 justify-center lg:justify-start">
              <Button
                size="lg"
                onClick={handleExpressInterest}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-8 rounded-full text-sm transition-all shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 border-0 h-12 min-w-[200px]"
                data-testid="button-express-interest"
              >
                {t("hero.expressInterest")}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button
                size="lg"
                onClick={() => { window.location.href = "/apply"; }}
                className="border border-white/25 hover:border-white/50 text-white font-semibold px-8 rounded-full text-sm transition-all backdrop-blur-sm hover:bg-white/5 bg-transparent h-12 min-w-[200px]"
              >
                Apply to Invest
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>

            {/* Social share */}
            <div className="flex justify-center lg:justify-start mb-8">
              <SocialShare
                size="sm"
                variant="default"
                className="bg-white/10 border border-white/20 text-white hover:bg-white/15 backdrop-blur-md text-xs font-medium"
              />
            </div>

            {/* Legal footer */}
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-300 justify-center lg:justify-start flex-wrap">
              <span>Wholesale Investors Only</span>
              <span className="w-1 h-1 rounded-full bg-slate-500" />
              <span>Corporations Act 2001 (Cth)</span>
              <span className="w-1 h-1 rounded-full bg-slate-500" />
              <span>Not Financial Advice</span>
            </div>
          </div>

          {/* ─── RIGHT: Metrics panel ─── */}
          <div className="w-full max-w-sm xl:max-w-md shrink-0 lg:self-center">
            <div className="bg-slate-900/70 backdrop-blur-xl border border-slate-700/40 rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">
                  Investment Metrics
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              </div>

              {[
                { label: "Target Raise",    value: "$2.5M",  unit: "AUD",      accent: true  },
                { label: "Target IRR",      value: "20.41",  unit: "%",        accent: false },
                { label: "Min. Investment", value: "$50K",   unit: "AUD",      accent: false },
                { label: "Phase 1 Courts",  value: "6",      unit: "Da Nang",  accent: false },
              ].map((m) => (
                <div
                  key={m.label}
                  className={`flex items-center justify-between rounded-xl px-4 py-3.5 border transition-colors ${
                    m.accent
                      ? "bg-emerald-500/10 border-emerald-500/25"
                      : "bg-slate-800/50 border-slate-700/30"
                  }`}
                >
                  <span className="text-xs text-slate-400">{m.label}</span>
                  <span className={`font-mono font-black text-xl ${m.accent ? "text-emerald-400" : "text-white"}`}>
                    {m.value}
                    <span className="text-[11px] font-semibold ml-2 text-slate-300">{m.unit}</span>
                  </span>
                </div>
              ))}

              {/* Investor interest bar */}
              <div className="pt-3 border-t border-slate-700/40">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-300">Investor Interest</span>
                  <span className="text-sm font-bold text-emerald-400 font-mono">
                    {investorCount} / 50
                  </span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-1000"
                    style={{ width: `${Math.min(100, (investorCount / 50) * 100)}%` }}
                  />
                </div>
                {spotsRemaining > 0 && (
                  <div className="text-xs text-slate-400 mt-1.5">
                    {spotsRemaining} spots remaining of 50 target
                  </div>
                )}
              </div>

              {/* IRR note */}
              <div className="pt-2 border-t border-slate-700/40">
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {t("hero.irrDisclaimer")}
                </p>
              </div>
            </div>

            {/* Mini market stats below panel */}
            <div className="grid grid-cols-2 gap-3 mt-3">
              {[
                { label: "Global Players", value: "25M+", sub: "+116% in 5 years"       },
                { label: "Market CAGR",    value: "26%",  sub: "Fastest-growing sport"  },
                { label: "Countries",      value: "110+", sub: "Padel established"       },
                { label: "Vietnam Rivals", value: "0",    sub: "Institutional operators" },
              ].map((s) => (
                <div
                  key={s.label}
                  className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-4 backdrop-blur-sm"
                >
                  <div className="text-xl font-black text-white font-mono">{s.value}</div>
                  <div className="text-xs text-slate-300 mt-0.5 font-semibold">{s.label}</div>
                  <div className="text-[11px] text-emerald-400 mt-0.5 font-medium">{s.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
