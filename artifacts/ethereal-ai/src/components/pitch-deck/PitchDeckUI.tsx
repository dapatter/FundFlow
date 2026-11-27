import { ReactNode } from "react";
import { InvestmentInstrument } from "@/lib/investment-terms";

export const DECK_IMG = (name: string) => `${import.meta.env.BASE_URL}deck/${name}`;

export function StarMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M13 3c.9 5.6 3.4 8.1 9 9-5.6.9-8.1 3.4-9 9-.9-5.6-3.4-8.1-9-9 5.6-.9 8.1-3.4 9-9Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M24.5 18c.45 2.8 1.7 4.05 4.5 4.5-2.8.45-4.05 1.7-4.5 4.5-.45-2.8-1.7-4.05-4.5-4.5 2.8-.45 4.05-1.7 4.5-4.5Z" fill="currentColor" />
    </svg>
  );
}

export function Background() {
  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#050505]" data-testid="slide-background">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,#1a1a1a_0%,#050505_55%)]" />
      <div className="absolute -bottom-40 -right-40 w-[60vw] h-[60vw] rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.10)_0%,transparent_60%)]" />
      <div className="absolute -top-40 -left-20 w-[40vw] h-[40vw] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.06)_0%,transparent_60%)]" />
      {/* Large outlined star motif from the Ethereal capability deck */}
      <svg className="absolute -right-24 -top-16 w-[38vw] max-w-[560px] text-orange-500/[0.07]" viewBox="0 0 100 100" fill="none">
        <path d="M50 4c3 26 20 43 46 46-26 3-43 20-46 46-3-26-20-43-46-46 26-3 43-20 46-46Z" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
      </svg>
      <svg className="absolute -left-32 bottom-[-20%] w-[42vw] max-w-[620px] text-orange-500/[0.05]" viewBox="0 0 100 100" fill="none">
        <path d="M50 4c3 26 20 43 46 46-26 3-43 20-46 46-3-26-20-43-46-46 26-3 43-20 46-46Z" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:28px_28px] [mask-image:linear-gradient(to_right,#000_0%,transparent_45%)]" />
    </div>
  );
}

export function SlideTitle({ eyebrow, title, subtitle }: { eyebrow: string; title: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="mb-8 md:mb-12 relative z-10 max-w-4xl">
      <div className="font-semibold text-xs md:text-sm text-orange-400 uppercase tracking-[0.28em] mb-4">{eyebrow}</div>
      <div className="flex items-start gap-3 md:gap-4">
        <StarMark className="w-7 h-7 md:w-10 md:h-10 text-white shrink-0 mt-1 md:mt-2" />
        <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.1]">{title}</h2>
      </div>
      {subtitle && <p className="mt-6 text-lg md:text-xl text-white/60 font-light leading-relaxed">{subtitle}</p>}
    </div>
  );
}

export function TermSheet({
  instrument,
  accent = false,
  compact = false,
}: {
  instrument: InvestmentInstrument;
  accent?: boolean;
  compact?: boolean;
}) {
  return (
    <div className={`relative flex flex-col h-full rounded-2xl overflow-hidden border backdrop-blur-md transition-colors ${accent ? "border-accent/40 bg-gradient-to-br from-orange-500/[0.08] to-white/[0.02] shadow-[0_0_50px_rgba(249,115,22,0.10)] hover:border-accent/60" : "border-white/10 bg-white/[0.04] hover:border-white/20"}`} data-testid={`termsheet-${instrument.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
      {accent && (
        <div className="absolute top-0 right-0 p-4 opacity-40">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path d="M0 0H32V32" stroke="currentColor" strokeWidth="1" />
            <path d="M16 0V32" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
            <path d="M0 16H32" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
          </svg>
        </div>
      )}
      <div className={`${compact ? "p-5 md:p-6" : "p-8 md:p-10"} border-b border-white/10`}>
        <div className={`flex flex-col md:flex-row md:justify-between md:items-start ${compact ? "gap-3" : "gap-6"}`}>
          <div>
            <div className={`text-[10px] font-mono uppercase tracking-[0.25em] mb-3 ${accent ? "text-accent" : "text-muted-foreground"}`}>{instrument.opportunityLabel}</div>
            <h3 className={`${compact ? "text-2xl md:text-3xl" : "text-3xl md:text-4xl"} font-bold text-white tracking-tight`}>{instrument.name}</h3>
          </div>
          <div className="inline-flex items-center px-4 py-2 rounded-lg border border-white/20 bg-white/5 text-sm font-mono text-white whitespace-nowrap shadow-inner">
            {instrument.target}
          </div>
        </div>
      </div>
      <div className={`${compact ? "p-5 md:p-6" : "p-8 md:p-10"} flex-1 flex flex-col justify-center`}>
        <div className={`grid ${compact ? "gap-3" : "gap-6"}`}>
          {instrument.terms.map((term, i) => (
            <div key={term.label} className={`flex flex-col md:flex-row md:justify-between md:items-baseline gap-2 ${i !== 0 ? `border-t border-white/10 ${compact ? "pt-3" : "pt-6"}` : ""}`}>
              <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground md:w-1/3">{term.label}</span>
              <div className="md:w-2/3 md:text-right">
                <span className={`${compact ? "text-sm md:text-base" : "text-base md:text-lg"} text-white font-medium block`}>{term.value}</span>
                {term.detail && <span className="block text-muted-foreground text-sm mt-1">{term.detail}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
