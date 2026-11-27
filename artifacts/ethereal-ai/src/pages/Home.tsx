import { useEffect, useState } from "react";
import { Footer } from "@/components/layout/Footer";
import { PitchDeckRequestForm } from "@/components/forms/PitchDeckRequestForm";
import { Button } from "@/components/ui/button";
import { ChevronRight, Lock, Globe, Building, ArrowDown, ShieldAlert, CheckCircle2, AlertCircle } from "lucide-react";
import SocialShare from "@/components/SocialShare";
import { EtherealLogo, SpartanLogo } from "@/components/BrandLockup";
import LanguageSelector from "@/components/LanguageSelector";
import { LandingCopy } from "@/components/LandingCopy";
import { HALL_1_SPV_TERMS, HOLDCO_TERMS, SUPPORTING_TERMS } from "@/lib/investment-terms";
import { SPARTAN_DISCLAIMER } from "@/lib/legal";
import {
  type InvestorRegion,
  parseInvestorRegion,
  parseInvestorRegionQuery,
  withInvestorRegion,
} from "@/lib/investor-gateway";

const regionDetails = {
  gulf: {
    label: "Middle East / Gulf",
    tagline: "Yield, hard asset, Australian jurisdiction, defined exit, no IPO dependency.",
    subtitle: "Targeting 14% base coupon via hard-asset AI infrastructure in a premium Australian jurisdiction. Defined 36-month exit without IPO dependency."
  },
  sea: {
    label: "Southeast Asia",
    tagline: "Familiar neocloud economics, take-or-pay capacity, sovereign-friendly positioning.",
    subtitle: "Sovereign-friendly neocloud economics. A take-or-pay capacity model in a tier-one Australian data centre, subject to final documentation."
  },
  us: {
    label: "United States",
    tagline: "Equipment-backed credit discipline, conservative residual assumptions.",
    subtitle: "Equipment-backed credit discipline. Underwritten on contract duration and conservative residual assumptions, explicitly independent of GPU appreciation or upstream cash before tests."
  }
};

export default function Home() {
  const [region, setRegion] = useState<InvestorRegion | null>(() => {
    if (typeof window === 'undefined') return null;
    const r = parseInvestorRegionQuery(window.location.search);
    if (r) {
      localStorage.setItem('ethereal-region', r);
      return r;
    }
    return parseInvestorRegion(localStorage.getItem('ethereal-region'));
  });

  const updateRegion = (r: InvestorRegion | null) => {
    setRegion(r);
    if (r) {
      localStorage.setItem('ethereal-region', r);
      const url = withInvestorRegion(window.location.href, r);
      window.history.pushState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      localStorage.removeItem('ethereal-region');
      const url = withInvestorRegion(window.location.href, null);
      window.history.pushState({}, '', url.toString());
    }
  };

  useEffect(() => {
    if (!region || !window.location.hash) return;

    const frame = window.requestAnimationFrame(() => {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [region]);

  if (!region) {
    return (
      <LandingCopy>
      <div className="min-h-[100dvh] flex flex-col bg-background selection:bg-accent selection:text-black justify-start items-center p-4 py-8 relative overflow-x-hidden">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.15)_0%,transparent_60%)]" />
        <div className="absolute inset-0 z-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)', backgroundSize: '32px 32px' }} />

        <div className="max-w-xl w-full border border-white/10 bg-card p-8 md:p-12 shadow-2xl relative z-10">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-muted to-accent" />
          <div className="mb-8 flex flex-col items-center gap-4">
            <EtherealLogo size="large" />
            <div className="flex items-center gap-3">
              <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                Capital raise by
              </span>
              <SpartanLogo compact />
            </div>
            <LanguageSelector />
          </div>
          <h1 className="text-2xl md:text-3xl font-serif text-white text-center mb-3">Invest in Australian Sovereign AI Data Infrastructure with Global Enterprise and Five Eyes Capability</h1>
          <p className="mx-auto mb-10 max-w-lg text-center text-sm leading-relaxed text-muted-foreground">
            Select your region to review the Hall 1 investment terms and request secure data room access.
          </p>

          <div className="space-y-3">
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-mono text-center mb-5">Select Investor Region</p>
            {(Object.keys(regionDetails) as InvestorRegion[]).map((r) => (
              <button
                key={r}
                onClick={() => updateRegion(r)}
                className="group flex w-full items-center justify-between border border-white/10 p-5 text-start transition-all hover:border-accent/50 hover:bg-white/5"
              >
                <div>
                  <div className="font-mono text-white text-sm uppercase tracking-wider">{regionDetails[r].label}</div>
                  <div className="text-xs text-muted-foreground mt-1.5 font-sans leading-relaxed">{regionDetails[r].tagline}</div>
                </div>
                <ChevronRight className="ms-4 h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-accent rtl:rotate-180" />
              </button>
            ))}
          </div>
          <div className="mt-10 pt-6 border-t border-white/5 text-center">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">
              Eligible Wholesale / Professional Investors Only
            </p>
          </div>
        </div>
        <div className="relative z-10 mt-6 w-full max-w-4xl border-t border-white/10 pt-5 text-center">
          <p className="font-mono text-[10px] uppercase tracking-wider text-white/60">
            Spartan Capital Management Pty Ltd · ABN 43 626 331 217 · AFSL 514394
          </p>
          <p className="mt-3 text-[10px] leading-relaxed text-white/40">
            {SPARTAN_DISCLAIMER}
          </p>
        </div>
      </div>
      </LandingCopy>
    );
  }

  const currentRegion = regionDetails[region];

  return (
    <LandingCopy>
    <div className="min-h-[100dvh] flex flex-col bg-background selection:bg-accent selection:text-black font-sans">
      <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/95 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <button
            type="button"
            aria-label="Change investor region"
            className="flex items-center gap-3 group cursor-pointer"
            onClick={() => updateRegion(null)}
          >
            <EtherealLogo size="nav" />
          </button>

          <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">
            <a
              href="https://spartancapital.com.au"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Spartan Capital Management"
              className="hidden lg:block transition-opacity hover:opacity-90"
            >
              <SpartanLogo compact />
            </a>
            <div className="hidden md:block"><LanguageSelector /></div>
            <button
              onClick={() => updateRegion(null)}
              className="hidden text-xs font-mono text-muted-foreground hover:text-white transition-colors sm:flex items-center gap-2"
            >
              <Globe className="w-3 h-3" />
              <span className="hidden sm:inline">{currentRegion.label}</span>
            </button>
            <Button
              onClick={() => document.getElementById('data-room')?.scrollIntoView({ behavior: 'smooth' })}
              className="font-mono text-xs font-bold rounded-none border border-accent/50 bg-transparent text-accent hover:bg-accent hover:text-background h-8 px-4"
            >
              DATA ROOM
            </Button>
            <div className="md:hidden"><LanguageSelector compact /></div>
          </div>
        </div>
      </nav>

      <main className="flex-1 flex flex-col">
        {/* HERO */}
        <section className="pt-24 pb-20 md:pt-32 md:pb-28 px-4 relative overflow-hidden">
          <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.15)_0%,transparent_60%)]" />
          <div className="absolute inset-0 z-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
          <div className="container relative z-10 max-w-5xl mx-auto">
            <div className="mb-6 flex items-center flex-wrap gap-3">
              <span className="px-2.5 py-1 border border-accent/30 bg-accent/10 text-accent font-mono text-[10px] uppercase tracking-widest">
                Hall 1 SPV
              </span>
              <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
                Private-Market Opportunity · Indicative Terms
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif text-white leading-[1.1] mb-8 max-w-4xl">
              Institutional AI-Infrastructure<br className="hidden md:block" /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-blue-300">Investment Gateway</span>
            </h1>
            <p className="mb-12 max-w-3xl border-s-2 border-accent/50 ps-6 text-lg leading-relaxed text-muted-foreground md:text-xl">
              {currentRegion.subtitle}
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <Button
                onClick={() => document.getElementById('data-room')?.scrollIntoView({ behavior: 'smooth' })}
                className="h-12 px-8 font-mono text-sm uppercase tracking-widest rounded-none bg-white text-black hover:bg-white/90 w-full sm:w-auto shadow-[0_0_20px_rgba(255,255,255,0.3)] transition-all hover:shadow-[0_0_30px_rgba(255,255,255,0.5)]"
              >
                Access Data Room
              </Button>
              <SocialShare size="default" className="w-full sm:w-auto rounded-none border-white/20 h-12" />
            </div>
          </div>
        </section>

        {/* UNDERWRITING OVERVIEW */}
        <section className="py-20 px-4 bg-card border-t border-white/10 relative z-10">
          <div className="container mx-auto max-w-5xl">
            <div className="mb-12">
              <h2 className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-4 flex items-center gap-2">
                <Building className="w-4 h-4" />
                Underwriting & Asset Overview
              </h2>
              <div className="h-px w-full bg-white/10" />
            </div>

            <div className="grid md:grid-cols-3 gap-8 md:gap-12">
              <div>
                <h3 className="text-sm font-mono text-white uppercase tracking-widest mb-6">The Asset</h3>
                <ul className="space-y-5 text-sm text-muted-foreground">
                  <li className="flex items-start gap-3">
                    <span className="text-accent mt-0.5">•</span>
                    <span className="leading-relaxed">ADC Fyshwick, Canberra</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-accent mt-0.5">•</span>
                    <span className="leading-relaxed">NVIDIA B300 cluster deployment</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-accent mt-0.5">•</span>
                    <span className="leading-relaxed">Take-or-pay offtake structure (in negotiation)</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-mono text-white uppercase tracking-widest mb-6">Capital Stack</h3>
                <ul className="space-y-5 text-sm text-muted-foreground">
                  <li className="flex items-start gap-3">
                    <span className="text-accent mt-0.5">•</span>
                    <span className="leading-relaxed">{SUPPORTING_TERMS.seniorGpuLvr}</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-accent mt-0.5">•</span>
                    <span className="leading-relaxed">{SUPPORTING_TERMS.dsra}</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-accent mt-0.5">•</span>
                    <span className="leading-relaxed">{SUPPORTING_TERMS.distributionPriority}</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-mono text-white uppercase tracking-widest mb-6">Distribution Rules</h3>
                <ul className="space-y-5 text-sm text-muted-foreground">
                  <li className="flex items-start gap-3">
                    <span className="text-accent mt-0.5">•</span>
                    <span className="leading-relaxed">{SUPPORTING_TERMS.cashCouponTest}</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-accent mt-0.5">•</span>
                    <span className="leading-relaxed">Monthly utilization reporting</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-accent mt-0.5">•</span>
                    <span className="leading-relaxed">Quarterly DSCR and covenant compliance reporting</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* SOVEREIGN AI POSITIONING */}
        <section className="border-t border-white/10 bg-background px-4 py-20">
          <div className="container mx-auto max-w-5xl">
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.5fr] lg:gap-16">
              <div>
                <div className="mb-5 font-mono text-xs uppercase tracking-[0.24em] text-accent">
                  Sovereign AI Infrastructure
                </div>
                <h2 className="mb-5 font-serif text-3xl leading-tight text-white md:text-4xl">
                  Australian compute, governed in Australia.
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Starting with contracted offtake is intended to de-risk the path to sovereign AI infrastructure. Subject to final documentation, Hall 1 pairs dedicated NVIDIA compute with Australian data residency and local operational control inside ADC Fyshwick.
                </p>
              </div>

              <div className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-3">
                {[
                  {
                    icon: Globe,
                    title: "Australian Jurisdiction",
                    body: "Infrastructure and data hosted within an Australian facility and legal framework.",
                  },
                  {
                    icon: Lock,
                    title: "Security Pathway",
                    body: "Designed to support security-conscious and regulated workloads. Any certification remains subject to independent assessment.",
                  },
                  {
                    icon: Building,
                    title: "Dedicated Capacity",
                    body: "A locally operated alternative for organisations seeking greater control than offshore public-cloud capacity.",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="bg-card p-6 md:p-7">
                      <Icon className="mb-5 h-5 w-5 text-accent" />
                      <h3 className="mb-3 font-mono text-xs uppercase tracking-widest text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">{item.body}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* CASH WATERFALL & COST CERTAINTY */}
        <section className="py-20 px-4 bg-background border-t border-white/10 relative z-10">
          <div className="container mx-auto max-w-5xl">
            <div className="grid lg:grid-cols-12 gap-12 lg:gap-16">

              {/* Left Column: Waterfall */}
              <div className="lg:col-span-5">
                <h3 className="text-sm font-mono text-white uppercase tracking-widest mb-8">Cash Waterfall Priority</h3>

                <div className="flex flex-col">
                  {/* Step 1 */}
                  <div className="border border-white/10 bg-card p-4 relative z-10">
                    <div className="text-xs font-mono text-muted-foreground uppercase mb-1">Priority 1</div>
                    <div className="text-white font-medium">Offtake Cash Revenue</div>
                  </div>

                  <div className="flex justify-center -my-1 relative z-0">
                    <div className="w-px h-6 bg-white/20"></div>
                    <ArrowDown className="absolute top-2 w-4 h-4 text-white/50 bg-[#060a14]" />
                  </div>

                  {/* Step 2 */}
                  <div className="border border-white/10 bg-card p-4 relative z-10">
                    <div className="text-xs font-mono text-muted-foreground uppercase mb-1">Priority 2</div>
                    <div className="text-white font-medium">Operating Expenses (Opex)</div>
                  </div>

                  <div className="flex justify-center -my-1 relative z-0">
                    <div className="w-px h-6 bg-white/20"></div>
                    <ArrowDown className="absolute top-2 w-4 h-4 text-white/50 bg-[#060a14]" />
                  </div>

                  {/* Step 3 */}
                  <div className="border border-white/10 bg-card p-4 relative z-10">
                    <div className="text-xs font-mono text-muted-foreground uppercase mb-1">Priority 3</div>
                    <div className="text-white font-medium">Senior Loan Service</div>
                  </div>

                  <div className="flex justify-center -my-1 relative z-0">
                    <div className="w-px h-6 bg-white/20"></div>
                    <ArrowDown className="absolute top-2 w-4 h-4 text-white/50 bg-[#060a14]" />
                  </div>

                  {/* Step 4 */}
                  <div className="border border-white/10 bg-card p-4 relative z-10">
                    <div className="text-xs font-mono text-muted-foreground uppercase mb-1">Priority 4</div>
                    <div className="text-white font-medium">Debt Service Reserve (DSRA)</div>
                  </div>

                  <div className="flex justify-center -my-1 relative z-0">
                    <div className="w-px h-6 bg-accent/40"></div>
                    <ArrowDown className="absolute top-2 w-4 h-4 text-accent bg-[#060a14]" />
                  </div>

                  {/* Step 5 */}
                  <div className="border border-accent/40 bg-accent/10 p-4 relative z-10 shadow-[0_0_20px_rgba(59,130,246,0.15)]">
                    <div className="text-xs font-mono text-accent uppercase mb-1">Priority 5</div>
                    <div className="text-white font-medium">SPV Preferred Equity</div>
                  </div>

                  <div className="flex justify-center -my-1 relative z-0">
                    <div className="w-px h-6 bg-white/20"></div>
                    <ArrowDown className="absolute top-2 w-4 h-4 text-white/50 bg-[#060a14]" />
                  </div>

                  {/* Step 6 */}
                  <div className="border border-white/10 bg-black p-4 relative z-10 opacity-75">
                    <div className="text-xs font-mono text-muted-foreground uppercase mb-1">Priority 6</div>
                    <div className="text-white font-medium">HoldCo / Common Equity</div>
                  </div>
                </div>
              </div>

              {/* Right Column: Cost Certainty */}
              <div className="lg:col-span-7">
                <h3 className="text-sm font-mono text-white uppercase tracking-widest mb-8">Cost Certainty & Counterparties</h3>

                <div className="grid sm:grid-cols-2 gap-4">
                  {/* Card 1 */}
                  <div className="border border-white/10 bg-card p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="font-mono text-sm text-white">Hyper Scalers</div>
                      <CheckCircle2 className="w-4 h-4 text-green-500/70" />
                    </div>
                    <div className="text-sm text-muted-foreground leading-relaxed">
                      B300 server and fabric pricing referenced to QU-1146_3 and QU-1138v2_3, dated 3–4 September 2026.
                    </div>
                  </div>

                  {/* Card 2 */}
                  <div className="border border-white/10 bg-card p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="font-mono text-sm text-white">ADC Fyshwick</div>
                      <CheckCircle2 className="w-4 h-4 text-green-500/70" />
                    </div>
                    <div className="text-sm text-muted-foreground leading-relaxed">
                      Data Hall 4 modelled on a 60-month whole-hall colocation and power structure.
                    </div>
                  </div>

                  {/* Card 3 */}
                  <div className="border border-white/10 bg-card p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="font-mono text-sm text-white">Megaport</div>
                      <CheckCircle2 className="w-4 h-4 text-green-500/70" />
                    </div>
                    <div className="text-sm text-muted-foreground leading-relaxed">
                      Connectivity pricing referenced to the 2 September 2026 quotation and 36-month service term.
                    </div>
                  </div>

                  {/* Card 4 */}
                  <div className="border border-white/10 bg-card p-5 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-accent/40" />
                    <div className="flex items-start justify-between mb-3">
                      <div className="font-mono text-sm text-white">GPU Loans / USD.AI</div>
                      <div className="px-2 py-0.5 bg-white/5 border border-white/10 text-[10px] uppercase font-mono text-muted-foreground">Indicative</div>
                    </div>
                    <div className="text-sm text-muted-foreground leading-relaxed">
                      Senior financing assumptions reference published rate-card parameters and remain subject to underwriting and documentation.
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* MODEL REFERENCE CASE */}
        <section id="model-reference" className="py-24 px-4 bg-card border-t border-white/10">
          <div className="container mx-auto max-w-5xl">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.6fr] lg:gap-16">
              <div>
                <div className="mb-5 font-mono text-xs uppercase tracking-[0.24em] text-accent">
                  Fully Costed HoldCo–SPV DCF
                </div>
                <h2 className="mb-5 font-serif text-3xl leading-tight text-white md:text-4xl">
                  A quote-anchored operating reference case.
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  The model begins with a 192-GPU Hall 1 deployment and tests a repeatable 512-GPU SPV expansion path from Year 2. Each expansion depends on contracted demand, separate financing approval, and executable supplier terms.
                </p>
                <div className="mt-7 border-s-2 border-accent/40 ps-5 text-xs leading-relaxed text-muted-foreground">
                  These are selected base-case inputs, not forecasts or guaranteed outcomes. Valuation outputs, formulas, sensitivities, quote schedules, and the complete workbook are available only after investor eligibility review and execution of an NDA.
                </div>
              </div>

              <div className="grid gap-px overflow-hidden border border-white/10 bg-white/10 sm:grid-cols-2">
                {[
                  { value: "192", label: "B300 GPUs in SPV-1 / Hall 1" },
                  { value: "512", label: "GPUs per contemplated expansion cluster" },
                  { value: "85%", label: "Take-or-pay coverage — base assumption" },
                  { value: "US$6", label: "Per GPU-hour — base assumption" },
                  { value: "36 mo", label: "Offtake and senior amortisation tenor" },
                  { value: "80%", label: "New-hardware senior LVR assumption" },
                  { value: "10%", label: "DSRA as a share of closing principal" },
                  { value: "4 yrs", label: "Modelled hardware replacement cycle" },
                ].map((item) => (
                  <div key={item.label} className="bg-background p-6 md:p-7">
                    <div className="mb-2 font-serif text-3xl text-white" dir="ltr">{item.value}</div>
                    <div className="font-mono text-[10px] uppercase leading-relaxed tracking-widest text-muted-foreground">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FINANCIAL INSTRUMENTS */}
        <section className="py-24 px-4 bg-background border-t border-white/10">
          <div className="container mx-auto max-w-5xl">
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Primary SPV */}
              <div className="border border-white/10 bg-card p-8 md:p-10 relative group hover:border-accent/40 transition-colors">
                <div className="absolute top-0 left-0 right-0 h-1 bg-accent/80" />
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h2 className="text-xs font-mono text-accent uppercase tracking-widest mb-2">{HALL_1_SPV_TERMS.opportunityLabel}</h2>
                    <h3 className="text-2xl font-serif text-white">{HALL_1_SPV_TERMS.name}</h3>
                  </div>
                    <span className="px-3 py-1 bg-white/5 border border-white/10 font-mono text-xs text-white" dir="ltr">
                    {HALL_1_SPV_TERMS.target}
                  </span>
                </div>

                <p className="text-sm text-muted-foreground mb-10 leading-relaxed min-h-[40px]">
                  {HALL_1_SPV_TERMS.description}
                </p>

                <div className="space-y-5 mb-6">
                  {HALL_1_SPV_TERMS.terms.map((term, index) => (
                    <div key={term.label} className={`flex justify-between items-end pb-3 gap-4 ${index < HALL_1_SPV_TERMS.terms.length - 1 ? "border-b border-white/5" : ""}`}>
                      <span className="text-xs font-mono text-muted-foreground uppercase">{term.label}</span>
                      <span className="text-sm font-mono text-white text-right">{term.value}{term.detail && <><br/><span className="text-muted-foreground text-[10px] md:text-xs mt-1 block">{term.detail}</span></>}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Secondary HoldCo */}
              <div className="border border-white/10 bg-black/40 backdrop-blur-sm p-8 md:p-10 group hover:border-white/30 transition-colors shadow-[0_0_20px_rgba(255,255,255,0.02)]">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h2 className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-2">{HOLDCO_TERMS.opportunityLabel}</h2>
                    <h3 className="text-2xl font-serif text-white">{HOLDCO_TERMS.name}</h3>
                  </div>
                    <span className="px-3 py-1 bg-white/5 border border-white/10 font-mono text-xs text-white" dir="ltr">
                    {HOLDCO_TERMS.target}
                  </span>
                </div>

                <p className="text-sm text-muted-foreground mb-10 leading-relaxed min-h-[40px]">
                  {HOLDCO_TERMS.description}
                </p>

                <div className="space-y-5 mb-6">
                  {HOLDCO_TERMS.terms.map((term, index) => (
                    <div key={term.label} className={`flex justify-between items-end pb-3 gap-4 ${index < HOLDCO_TERMS.terms.length - 1 ? "border-b border-white/5" : ""}`}>
                      <span className="text-xs font-mono text-muted-foreground uppercase">{term.label}</span>
                      <span className="text-sm font-mono text-white text-right">{term.value}{term.detail && <><br/><span className="text-muted-foreground text-[10px] md:text-xs mt-1 block">{term.detail}</span></>}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CEO */}
        <section className="border-t border-white/10 bg-card px-4 py-20">
          <div className="container mx-auto max-w-5xl">
            <div className="grid items-center gap-8 border border-white/10 bg-background p-8 md:grid-cols-[0.7fr_1.5fr] md:p-10">
              <div>
                <div className="mb-3 font-mono text-xs uppercase tracking-[0.24em] text-accent">
                  Founder & CEO
                </div>
                <h2 className="font-serif text-3xl text-white">Kristoffer Sheather</h2>
              </div>
              <div className="border-t border-white/10 pt-6 md:border-s md:border-t-0 md:ps-10 md:pt-0">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Founded and exited CloudCentral, an Australian sovereign-cloud platform operated from 2010 to 2017. His experience spans Australian cloud infrastructure, public-sector delivery, and the development of locally controlled compute platforms.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* KEY RISKS */}
        <section className="py-20 px-4 bg-background border-t border-white/10">
          <div className="container mx-auto max-w-5xl">
            <div className="mb-10">
              <h2 className="text-xs font-mono text-destructive uppercase tracking-widest mb-4 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                Key Investment Risks
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl">
                This is a high-risk private market opportunity. Returns are not guaranteed. Investors should review the complete risk disclosures in the Information Memorandum.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { title: "Illiquidity", desc: "No public market. Capital is locked for the duration of the instrument." },
                { title: "GPU Residual & Tech", desc: "Rapid hardware obsolescence may reduce collateral and exit value." },
                { title: "Offtake Counterparty", desc: "Revenue depends on final documentation and the counterparty's creditworthiness." },
                { title: "Facility & Delay", desc: "Deployment subject to data center and supply chain timing." },
                { title: "Senior Enforcement", desc: "Senior lenders have priority over SPV distributions and collateral." },
                { title: "AUD/USD FX", desc: "Currency fluctuations impact revenue, costs, and returns." },
                { title: "Single-Hall Concentration", desc: "Asset is confined to a single geographic site (ADC Fyshwick)." },
                { title: "No Guaranteed Returns", desc: "Distributions require passing strict DSCR and reserve tests." },
              ].map((risk, i) => (
                <div key={i} className="border border-white/5 bg-card p-4 hover:border-white/20 transition-colors">
                  <div className="flex items-start gap-2 mb-2">
                    <AlertCircle className="w-3.5 h-3.5 text-destructive shrink-0 mt-0.5" />
                    <h4 className="font-mono text-xs text-white uppercase">{risk.title}</h4>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed pl-5">{risk.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* REGISTRATION GATE */}
        <section id="data-room" className="py-24 px-4 bg-card border-t border-white/10 relative">
          <div className="container mx-auto max-w-3xl relative z-10">
            <div className="text-center mb-12">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent/10 border border-accent/20 mb-6">
                <Lock className="w-8 h-8 text-accent" />
              </div>
              <h2 className="text-3xl font-serif text-white mb-4">Unlock Due Diligence Materials</h2>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-xl mx-auto mb-8">
                Submit an eligibility request to begin the NDA process. After review and execution of an NDA, approved investors may receive the investor deck, IM, fully costed HoldCo–SPV DCF, sensitivities, supplier quotations, offtake materials, and a management/follow-up call.
              </p>

              <div className="bg-white/5 border border-white/10 px-4 py-3 text-xs text-muted-foreground font-mono uppercase tracking-widest inline-block">
                Indicative Terms Only · No Public Offer<br />
                <span className="text-[10px] mt-1 block">Eligible wholesale, professional & accredited investors only · NDA required for model access.</span>
              </div>
            </div>

            <div className="bg-background shadow-2xl">
              <PitchDeckRequestForm initialRegion={region} />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
    </LandingCopy>
  );
}