import { HALL_1_SPV_TERMS, HOLDCO_TERMS, SUPPORTING_TERMS } from "@/lib/investment-terms";
import { DECK_IMG, SlideTitle, TermSheet } from "./PitchDeckUI";
import { EtherealMark } from "./EtherealMark";
import { motion, AnimatePresence } from "framer-motion";

export function SlideRenderer({ index, direction, downloadHref }: { index: number, direction: number, downloadHref?: string | null }) {
  const variants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 30 : -30,
      opacity: 0,
      scale: 0.98,
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
      scale: 1,
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? 30 : -30,
      opacity: 0,
      scale: 0.98,
    })
  };

  return (
    <AnimatePresence mode="wait" custom={direction}>
      <motion.div
        key={index}
        custom={direction}
        variants={variants}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{
          x: { type: "spring", stiffness: 300, damping: 30 },
          opacity: { duration: 0.3 },
          scale: { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
        }}
        className="absolute inset-0 flex flex-col p-6 md:p-12 lg:p-20 overflow-y-auto"
        data-testid={`slide-container-${index}`}
      >
        <SlideContent index={index} downloadHref={downloadHref} />
      </motion.div>
    </AnimatePresence>
  );
}

function SlideContent({ index, downloadHref }: { index: number; downloadHref?: string | null }) {
  switch (index) {
    case 0:
      return (
        <div className="flex-1 grid lg:grid-cols-[1.1fr_1fr] gap-8 lg:gap-12 items-center relative z-10 h-full">
          <div className="flex flex-col justify-center">
            <div className="flex items-center gap-3 mb-6">
              <EtherealMark className="w-9 h-9" />
              <span className="text-2xl md:text-3xl font-semibold text-white tracking-tight">Ethereal.AI</span>
            </div>
            <div className="h-px w-40 bg-white/20 mb-8" />
            <div className="inline-flex self-start items-center gap-2 rounded-full border border-orange-500/40 bg-orange-500/10 px-4 py-1.5 text-xs md:text-sm font-semibold uppercase tracking-[0.25em] text-orange-400 mb-6">
              Hall 1 Investment Opportunity
            </div>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 tracking-tight leading-[1.05]">
              Sovereign AI Infrastructure <span className="text-orange-400">for Australia</span>
            </h1>
            <p className="text-base md:text-xl text-white/70 max-w-2xl font-light leading-relaxed">
              Hall 1 SPV Preferred Equity is the primary opportunity, with a HoldCo Note / SAFE as the secondary opportunity.
            </p>
            <p className="mt-8 text-sm text-white/50">Presented by Kristoffer Sheather, CEO</p>
          </div>
          <div className="relative hidden md:flex items-center justify-center">
            <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(56,189,248,0.18)_0%,transparent_65%)]" />
            <img src={DECK_IMG("cluster.webp")} alt="Ethereal sovereign AI cloud cluster illustration" className="relative w-full max-w-[640px] object-contain [mask-image:radial-gradient(ellipse_at_center,#000_50%,transparent_72%)]" />
          </div>
        </div>
      );
    case 1:
      return (
        <div className="flex-1 flex flex-col h-full justify-center-safe">
          <SlideTitle
            eyebrow="The opportunity"
            title="Two distinct entry points, one current Hall 1 strategy."
          />
          <div className="grid md:grid-cols-2 gap-6 md:gap-8 flex-1 min-h-0 items-stretch">
            <TermSheet instrument={HALL_1_SPV_TERMS} accent compact />
            <TermSheet instrument={HOLDCO_TERMS} compact />
          </div>
          <p className="mt-6 md:mt-8 text-xs text-muted-foreground font-mono tracking-wide">
            {SUPPORTING_TERMS.disclaimer}
          </p>
        </div>
      );
    case 2:
      return (
        <div className="flex-1 grid lg:grid-cols-[1.6fr_1fr] gap-8 lg:gap-12 h-full items-center">
          <div className="flex flex-col justify-center">
            <SlideTitle eyebrow="Hall 1" title={<>A quote-anchored first deployment in <span className="text-orange-400">Canberra</span>.</>} />
            <div className="grid gap-4 md:gap-5">
              {[
                ["Facility", "ADC Fyshwick, Canberra"],
                ["Compute", "192 NVIDIA B300 GPUs in SPV-1 / Hall 1"],
                ["Expansion discipline", "Any later cluster depends on contracted demand, separate financing approval, and executable supplier terms."],
              ].map(([title, body]) => (
                <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 md:p-6 backdrop-blur-sm">
                  <h3 className="text-orange-400 text-sm md:text-base font-semibold uppercase tracking-[0.18em] mb-2">{title}</h3>
                  <p className="text-white text-lg md:text-xl leading-relaxed font-light">{body}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="hidden lg:block h-full max-h-[620px] rounded-3xl overflow-hidden border border-white/10 shadow-[0_0_60px_rgba(249,115,22,0.15)]">
            <img src={DECK_IMG("chip.webp")} alt="NVIDIA-class GPU processor" className="w-full h-full object-cover" />
          </div>
        </div>
      );
    case 3:
      return (
        <div className="flex-1 grid lg:grid-cols-[1.5fr_1fr] gap-8 lg:gap-12 h-full items-center">
          <div className="flex flex-col justify-center">
          <SlideTitle eyebrow="Sovereign AI" title="Australian compute, governed in Australia." />
          <div className="grid gap-6 md:gap-8 mt-4 md:mt-8 max-w-4xl flex-1 content-center">
            {[
              "Dedicated NVIDIA compute hosted within an Australian facility and legal framework.",
              "Local operational control and Australian data residency.",
              "Designed to support security-conscious and regulated workloads; any certification remains subject to independent assessment.",
              "A locally operated alternative for organisations seeking greater control than offshore public-cloud capacity.",
            ].map((item, i) => (
              <div key={i} className="flex gap-6 items-start group">
                <div className="w-10 h-10 rounded-full border border-orange-500/40 bg-orange-500/10 flex items-center justify-center shrink-0 mt-1 group-hover:border-accent/80 group-hover:bg-accent/10 transition-colors">
                  <div className="w-2 h-2 bg-orange-400 rounded-full group-hover:bg-accent transition-colors" />
                </div>
                <p className="text-lg md:text-2xl text-white/90 leading-relaxed font-light">{item}</p>
              </div>
            ))}
          </div>
          </div>
          <div className="hidden lg:block h-full max-h-[620px] rounded-3xl overflow-hidden border border-white/10">
            <img src={DECK_IMG("datacentre.webp")} alt="Australian data centre hall" className="w-full h-full object-cover" />
          </div>
        </div>
      );
    case 4:
      return (
        <div className="flex-1 flex flex-col h-full justify-center-safe">
          <SlideTitle eyebrow="Commercial structure" title="Offtake is in negotiation, not represented as executed." />
          <div className="flex-1 flex flex-col justify-center max-w-4xl">
            <div className="relative p-8 md:p-12 rounded-r-2xl border-l-4 border-accent bg-accent/5 mb-10 backdrop-blur-sm">
              <div className="absolute top-0 right-0 p-4 opacity-20 hidden md:block">
                <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
                  <path d="M0 0H80V80" stroke="hsl(var(--accent))" strokeWidth="1" />
                  <path d="M0 80L80 0" stroke="hsl(var(--accent))" strokeWidth="1" />
                </svg>
              </div>
              <p className="text-2xl md:text-4xl text-white font-medium leading-snug tracking-tight">
                The reference structure contemplates take-or-pay capacity over a 36-month tenor, subject to final documentation.
              </p>
            </div>
            <div className="grid gap-5">
              {[
                "Contracted demand is a condition for contemplated expansion.",
                "Base-case operating inputs are not forecasts or guaranteed outcomes.",
                "No allocation, scarcity, customer commitment, or executed offtake claim is made in this deck.",
              ].map((item, i) => (
                <div key={i} className="flex gap-4 items-center">
                  <div className="w-1 h-1 bg-white/50 shrink-0" />
                  <p className="text-base md:text-lg text-muted-foreground font-light">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    case 5:
      return (
        <div className="flex-1 flex flex-col h-full justify-center-safe">
          <SlideTitle eyebrow="Capital stack" title="Credit discipline ahead of preferred distributions." />
          <div className="grid md:grid-cols-3 gap-6 md:gap-8 flex-1 items-center">
            {[
              { text: SUPPORTING_TERMS.seniorGpuLvr, num: "01" },
              { text: SUPPORTING_TERMS.dsra, num: "02" },
              { text: SUPPORTING_TERMS.distributionPriority, num: "03" }
            ].map((item) => (
              <div key={item.num} className="relative p-8 md:p-12 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm h-full flex flex-col items-center text-center justify-center group overflow-hidden hover:border-white/30 transition-all">
                <div className="absolute inset-0 bg-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="text-7xl md:text-8xl font-mono text-white/5 font-light tracking-tighter mb-8 relative z-10 group-hover:text-accent/20 transition-colors">{item.num}</div>
                <p className="text-xl md:text-2xl text-white font-light leading-relaxed relative z-10">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      );
    case 6:
      return (
        <div className="flex-1 flex flex-col h-full justify-center-safe">
          <SlideTitle eyebrow="Controlled waterfall" title="Cash is applied in a defined order." />
          <div className="flex flex-col md:flex-row gap-2 md:gap-4 flex-1 items-center justify-center w-full max-w-6xl mx-auto">
            {[
              "Offtake cash revenue",
              "Operating expenses",
              "Senior loan service",
              "DSRA",
              "SPV Preferred Equity",
              "HoldCo / common equity"
            ].map((item, i) => {
              const isAccent = i === 4;
              return (
                <div key={item} className={`flex-1 w-full flex flex-row md:flex-col items-center md:items-start relative p-4 md:p-6 border h-auto md:h-64 rounded-2xl ${isAccent ? "border-accent bg-accent/10 z-10 md:scale-110 shadow-[0_0_40px_rgba(249,115,22,0.25)]" : "border-white/10 bg-white/[0.04]"} backdrop-blur-sm transition-all`}>
                  <div className={`text-xs font-mono md:mb-6 w-20 md:w-auto shrink-0 ${isAccent ? "text-accent" : "text-white/40"}`}>STEP 0{i + 1}</div>
                  <div className={`text-sm md:text-lg font-light ${isAccent ? "text-white font-medium" : "text-white/80"}`}>{item}</div>
                  {i < 5 && (
                    <>
                      <div className="absolute right-[-14px] top-1/2 -translate-y-1/2 z-20 hidden md:flex items-center justify-center w-7 h-7 rounded-full bg-[#03060c] border border-white/20 text-white/50">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M5 12h14M12 5l7 7-7 7"/>
                        </svg>
                      </div>
                      <div className="absolute bottom-[-14px] left-1/2 -translate-x-1/2 z-20 flex md:hidden items-center justify-center w-7 h-7 rounded-full bg-[#03060c] border border-white/20 text-white/50 transform rotate-90">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M5 12h14M12 5l7 7-7 7"/>
                        </svg>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    case 7:
      return (
        <div className="flex-1 flex flex-col h-full justify-center-safe">
          <SlideTitle eyebrow="Primary opportunity" title="Hall 1 SPV Preferred Equity" />
          <div className="max-w-5xl flex-1 flex flex-col justify-center">
            <TermSheet instrument={HALL_1_SPV_TERMS} accent />
            <div className="mt-8 p-4 border-l-2 border-accent/50 bg-accent/5">
              <p className="text-sm md:text-base text-white/80 font-light leading-relaxed">
                The issuer may capitalize unpaid coupon amounts as PIK. Security is an SPV share pledge and controlled waterfall, with no lien over GPUs.
              </p>
            </div>
          </div>
        </div>
      );
    case 8:
      return (
        <div className="flex-1 flex flex-col h-full justify-center-safe">
          <SlideTitle eyebrow="Secondary opportunity" title="HoldCo Note / SAFE" />
          <div className="max-w-5xl flex-1 flex flex-col justify-center">
            <TermSheet instrument={HOLDCO_TERMS} />
            <div className="mt-8 p-4 border-l-2 border-white/20 bg-white/5">
              <p className="text-sm md:text-base text-white/80 font-light leading-relaxed">
                If a note does not convert, it is repayable at 1.0x plus accrued interest, subject to available cash.
              </p>
            </div>
          </div>
        </div>
      );
    case 9:
      return (
        <div className="flex-1 flex flex-col h-full justify-center-safe">
          <SlideTitle eyebrow="Supporting terms" title="Underwriting guardrails and tenor." />
          <div className="grid gap-4 md:gap-6 max-w-4xl flex-1 content-center">
            {[
              SUPPORTING_TERMS.seniorGpuLvr,
              SUPPORTING_TERMS.dsra,
              SUPPORTING_TERMS.cashCouponTest,
              SUPPORTING_TERMS.tenor,
            ].map((item, i) => (
              <div key={i} className="flex gap-6 items-center p-6 md:p-8 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm group hover:border-accent/30 transition-colors">
                <div className="font-mono text-accent text-lg md:text-xl w-12 shrink-0">0{i+1}</div>
                <p className="text-xl md:text-2xl text-white font-light">{item}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-xs text-muted-foreground font-mono">{SUPPORTING_TERMS.disclaimer}</p>
        </div>
      );
    case 10:
      return (
        <div className="flex-1 flex flex-col h-full justify-center-safe">
          <SlideTitle eyebrow="Reporting & controls" title="Ongoing visibility around the asset and covenants." />
          <div className="grid md:grid-cols-2 gap-6 md:gap-8 max-w-5xl flex-1 content-center">
            {[
              { title: "Monthly", body: "Monthly utilization reporting." },
              { title: "Quarterly", body: "Quarterly DSCR and covenant-compliance reporting." },
              { title: "Priority", body: "Preferred distributions follow senior debt service and DSRA requirements." },
              { title: "Coupon Test", body: "Cash coupon is permitted only when DSCR is at least 1.15x." },
            ].map((item) => (
              <div key={item.title} className="p-8 md:p-10 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm hover:bg-white/5 transition-colors">
                <div className="font-mono text-xs md:text-sm text-accent uppercase tracking-[0.2em] mb-6 flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-accent" />
                  {item.title}
                </div>
                <p className="text-xl md:text-2xl text-white font-light leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      );
    case 11:
      return (
        <div className="flex-1 flex flex-col h-full justify-center-safe">
          <SlideTitle eyebrow="Key risks" title="A high-risk private-market opportunity." />
          <div className="grid md:grid-cols-2 gap-6 md:gap-8 flex-1 content-center max-w-6xl">
            {[
              ["Offtake", "Commercial terms remain in negotiation and subject to final documentation."],
              ["Financing", "Senior financing assumptions remain subject to underwriting and documentation."],
              ["Technology", "Hardware performance, deployment timing, and residual value may differ from assumptions."],
              ["Liquidity", "Redemption and HoldCo repayment depend on the applicable terms and available sources of cash."],
            ].map(([title, body]) => (
              <div key={title} className="relative p-8 md:p-10 rounded-2xl border border-destructive/20 bg-destructive/5 overflow-hidden group hover:bg-destructive/10 transition-colors backdrop-blur-sm">
                <div className="absolute top-0 left-0 w-1 h-full bg-destructive/50 group-hover:bg-destructive transition-colors" />
                <h3 className="font-mono text-destructive text-sm md:text-base uppercase tracking-widest mb-4 md:mb-6 flex items-center gap-3 font-medium">
                  <svg width="14" height="14" viewBox="0 0 12 12" fill="none"><path d="M6 1L1 10H11L6 1Z" stroke="currentColor" strokeWidth="1.5"/></svg>
                  {title}
                </h3>
                <p className="text-white/90 text-lg md:text-xl font-light leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      );
    case 12:
      return (
        <div className="flex-1 flex flex-col h-full justify-center-safe">
          <SlideTitle eyebrow="NDA data room" title="Detailed underwriting remains controlled." />
          <div className="flex-1 flex flex-col justify-center max-w-5xl">
            <p className="text-3xl md:text-4xl text-white font-light leading-relaxed mb-12 md:mb-16 tracking-tight">
              The complete DCF, formulas, sensitivities, valuation outputs, quote schedules, and complete workbook are available only after investor eligibility review and execution of an NDA.
            </p>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm p-8 md:p-10 flex gap-6 md:gap-8 items-start relative overflow-hidden">
              <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.03)_50%,transparent_75%)] bg-[length:250%_250%] animate-[shimmer_5s_infinite_linear]" />
              <svg className="w-8 h-8 md:w-10 md:h-10 text-muted-foreground shrink-0 relative z-10 mt-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
              <p className="text-xl md:text-2xl text-muted-foreground font-light leading-relaxed relative z-10">
                This deck and the Investment Overview intentionally contain no detailed DCF output, valuation conclusion, sensitivity table, or supplier quote schedule.
              </p>
            </div>
          </div>
        </div>
      );
    case 13:
      return (
        <div className="flex-1 flex flex-col h-full justify-center-safe relative">
          <img src={DECK_IMG("rocket.webp")} alt="" aria-hidden="true" className="hidden lg:block absolute -left-6 bottom-0 w-[260px] opacity-90 pointer-events-none" />
          <SlideTitle eyebrow="Investor process" title="From indicative review to final documentation." />
          <div className="flex flex-col md:flex-row gap-4 md:gap-6 flex-1 items-center justify-center w-full max-w-6xl mx-auto relative z-10 lg:pl-48">
            {[
              "Review indicative terms",
              "Complete eligibility and NDA process",
              "Access detailed data room",
              "Review and execute final documents"
            ].map((item, i) => (
              <div key={item} className="flex-1 w-full relative p-6 md:p-10 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm flex flex-col h-full md:h-80 justify-between group hover:border-accent/40 transition-colors">
                <div className="inline-flex self-start items-center rounded-lg bg-orange-500/10 border border-orange-500/30 px-3 py-1 text-orange-400 text-2xl md:text-4xl font-bold mb-6">0{i + 1}</div>
                <p className="text-lg md:text-2xl text-white font-light mt-auto">{item}</p>
                {i < 3 && (
                  <div className="absolute -right-5 top-1/2 -translate-y-1/2 z-20 hidden md:block text-accent">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                      <path d="M5 12h14M12 5l7 7-7 7"/>
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    case 14:
      return (
        <div className="flex-1 flex flex-col justify-center items-center text-center h-full relative z-10 rounded-3xl overflow-hidden border border-white/10">
          <img src={DECK_IMG("datacentre.webp")} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/55" />
          <div className="relative z-10 px-6 py-10 flex flex-col items-center">
            <div className="text-orange-400 text-sm md:text-base font-semibold tracking-[0.35em] uppercase mb-6">Hall 1 · Canberra</div>
            <h2 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-8 tracking-tight leading-[1.1] drop-shadow-2xl">
              Let's build the future of <span className="text-orange-400">AI in Australia</span> together.
            </h2>
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-10 text-lg md:text-xl text-white font-light mb-10">
              <div className="flex items-center gap-3"><span className="w-3 h-3 rounded-full bg-orange-400 shadow-[0_0_10px_rgba(249,115,22,0.9)]" /> Primary: {HALL_1_SPV_TERMS.target}</div>
              <div className="flex items-center gap-3"><span className="w-3 h-3 rounded-full bg-white/50" /> Secondary: {HOLDCO_TERMS.target}</div>
            </div>
            <button
              onClick={() => window.location.href = "mailto:invest@etherealai.com.au"}
              className="inline-flex h-14 md:h-16 items-center justify-center gap-3 rounded-xl bg-orange-500 px-10 text-sm md:text-base font-bold uppercase tracking-widest text-black hover:bg-orange-400 transition-colors shadow-[0_0_40px_rgba(249,115,22,0.45)]"
              data-testid="button-request-nda"
            >
              Request the NDA Data Room
            </button>
            {downloadHref && (
              <a
                href={downloadHref}
                download="Ethereal-AI-Investment-Overview.pdf"
                className="mt-4 inline-flex h-12 items-center justify-center rounded-xl border border-orange-500/60 bg-black/40 px-8 text-sm font-bold uppercase tracking-widest text-orange-300 hover:bg-orange-500/15 transition-colors"
                data-testid="link-download-overview-closing"
              >
                Download Investment Overview (PDF)
              </a>
            )}
            <div className="mt-10 flex items-center gap-4 rounded-2xl border border-white/15 bg-black/50 backdrop-blur-md px-5 py-3 text-left">
              <img src={DECK_IMG("ceo.webp")} alt="Kristoffer Sheather" className="w-14 h-14 rounded-xl object-cover" />
              <div>
                <div className="text-white font-semibold">Kristoffer Sheather <span className="ml-2 rounded bg-orange-500 px-1.5 py-0.5 text-[10px] font-bold uppercase text-black">CEO</span></div>
                <div className="text-white/60 text-sm">Ethereal.AI</div>
              </div>
            </div>
            <p className="mt-8 text-xs text-white/50 max-w-2xl">{SUPPORTING_TERMS.disclaimer}</p>
          </div>
        </div>
      );
    default:
      return null;
  }
}
