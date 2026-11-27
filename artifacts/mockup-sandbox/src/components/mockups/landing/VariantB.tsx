const DOMAIN = "https://6696d805-98cb-4f30-bba2-d831ec9ee538-00-3exonv6931et.kirk.replit.dev";
const DRAGON  = `${DOMAIN}/dragon-hero.png`;
const VENUE   = `${DOMAIN}/images/pdf/padel-venue.png`;
const PLAYERS = `${DOMAIN}/images/pdf/padel-players.png`;
const AERIAL  = `${DOMAIN}/images/pdf/padel-aerial.png`;

const metrics = [
  { label: "Target Raise",     value: "$2.5M",   unit: "AUD",   accent: true },
  { label: "3-Year IRR",       value: "20.41",   unit: "%",     accent: false },
  { label: "Min. Investment",  value: "$50K",    unit: "AUD",   accent: false },
  { label: "Phase 1 Courts",   value: "6",       unit: "Da Nang", accent: false },
];

const pillars = [
  {
    num: "01", title: "Exclusive Distribution", color: "emerald",
    body: "Secured Laykold premium court distribution rights for Vietnam, Laos & Cambodia — the same surface used at the US and Australian Opens.",
  },
  {
    num: "02", title: "First-Mover Market", color: "emerald",
    body: "Zero institutional padel operators nationally in Vietnam today. High racket sports participation and 100M+ addressable population.",
  },
  {
    num: "03", title: "Capital-Efficient Model", color: "emerald",
    body: "$605K CapEx for 6 courts vs $5M+ for a tennis club. 6 revenue streams from day one — court hire, memberships, coaching, events, F&B, franchise.",
  },
  {
    num: "04", title: "AFSL-Backed Structure", color: "emerald",
    body: "Managed by Spartan Capital Management Pty Ltd (AFSL 514394, ACN 626 331 217). Equity structure with 3–5 year exit via trade sale or refinancing.",
  },
];

const pl = [
  { yr: "Y1 2025–26", rev: 497, net: -221 },
  { yr: "Y2 2026–27", rev: 657, net: 536 },
  { yr: "Y3 2027–28", rev: 719, net: 590 },
];
const maxRev = 719;

const terms = [
  { k: "Entity",          v: "VTNAM Sports Management LLC" },
  { k: "Structure",       v: "Equity (ordinary shares)" },
  { k: "Total Raise",     v: "$2,500,000 AUD" },
  { k: "Minimum",         v: "$50,000 AUD per investor" },
  { k: "Target IRR",      v: "20.41% — 3-year Da Nang POC" },
  { k: "Exit Horizon",    v: "3–5 years (trade sale / refinancing)" },
  { k: "Investor Type",   v: "Wholesale / Sophisticated only" },
  { k: "Licence",         v: "Spartan Capital Management Pty Ltd · AFSL 514394" },
];

export default function VariantB() {
  return (
    <div className="bg-[#030712] text-white font-sans antialiased">
      {/* ── NAV ── */}
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-10 py-4 bg-[#030712]/90 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="w-7 h-7 bg-emerald-500" style={{ clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)" }} />
          <div>
            <div className="text-sm font-black tracking-wider text-white">SPARTAN CAPITAL</div>
            <div className="text-[9px] text-emerald-400/70 tracking-[0.2em] uppercase">AFSL 514394</div>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-1 text-xs text-slate-400">
          {["Opportunity","Financials","Rollout","Terms","Team"].map((n) => (
            <a key={n} className="px-4 py-2 hover:text-white hover:bg-white/5 rounded-md transition-colors cursor-pointer">{n}</a>
          ))}
        </div>
        <button className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-5 py-2.5 rounded-md transition-colors tracking-wide">
          <span>EXPRESS INTEREST</span>
          <span>→</span>
        </button>
      </header>

      {/* ── HERO — split layout ── */}
      <section className="relative min-h-screen flex overflow-hidden pt-16">
        {/* Background */}
        <img src={DRAGON} alt="" className="absolute inset-0 w-full h-full object-cover opacity-30" style={{ filter: "saturate(1.1) contrast(1.05)" }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(105deg, rgba(3,7,18,0.98) 0%, rgba(3,7,18,0.92) 55%, rgba(3,7,18,0.55) 100%)" }} />
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 40% 50% at 5% 95%, rgba(52,211,153,0.12) 0%, transparent 65%)" }} />

        {/* Left — copy */}
        <div className="relative z-10 flex flex-col justify-center px-10 md:px-16 pt-16 pb-24 w-full md:w-1/2">
          <div className="inline-flex items-center gap-2 mb-8">
            <div className="h-px w-12 bg-emerald-500" />
            <span className="text-[10px] font-bold tracking-[0.3em] text-emerald-400 uppercase">Investment Opportunity · 2025</span>
          </div>

          <h1 className="text-5xl lg:text-6xl font-black leading-[1.05] text-white mb-2 tracking-tight">
            VTNAM Sports<br />
            <span className="text-emerald-400">Management LLC</span>
          </h1>
          <p className="text-slate-300 text-lg font-light mb-3">
            Padel Tennis · Vietnam · First-Mover
          </p>
          <p className="text-slate-400 text-sm leading-relaxed max-w-lg mb-10">
            Vietnam's first institutional padel tennis operation — 6 courts in Da Nang with exclusive Laykold distribution rights across Vietnam, Laos & Cambodia.
            Managed by Spartan Capital Management Pty Ltd (AFSL 514394).
          </p>

          <div className="flex items-center gap-4">
            <button className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-7 py-3 rounded-md text-sm tracking-wide transition-colors">
              EXPRESS INTEREST
            </button>
            <button className="border border-slate-700 hover:border-emerald-500/40 text-slate-300 font-semibold px-7 py-3 rounded-md text-sm transition-colors">
              VIEW PITCH DECK
            </button>
          </div>

          <div className="mt-12 pt-10 border-t border-slate-800/60 flex items-center gap-6 text-xs text-slate-500">
            <span>Wholesale Investors Only</span>
            <span className="w-1 h-1 rounded-full bg-slate-700" />
            <span>Corporations Act 2001 (Cth)</span>
            <span className="w-1 h-1 rounded-full bg-slate-700" />
            <span>Not Financial Advice</span>
          </div>
        </div>

        {/* Right — live metrics panel */}
        <div className="relative z-10 hidden md:flex flex-col justify-center px-8 py-24 w-1/2">
          <div className="bg-slate-900/70 backdrop-blur-xl border border-slate-700/40 rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">Investment Metrics</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            {metrics.map((m) => (
              <div key={m.label} className={`flex items-center justify-between rounded-lg px-4 py-3.5 border ${m.accent ? "bg-emerald-500/10 border-emerald-500/25" : "bg-slate-800/50 border-slate-700/30"}`}>
                <span className="text-xs text-slate-400">{m.label}</span>
                <span className={`font-mono font-black text-xl ${m.accent ? "text-emerald-400" : "text-white"}`}>
                  {m.value}<span className="text-xs font-normal ml-0.5 text-slate-500">{m.unit}</span>
                </span>
              </div>
            ))}
            <div className="pt-3 border-t border-slate-700/40">
              <div className="text-[10px] text-slate-500 mb-2">3-Year Revenue Projection</div>
              {pl.map((row) => (
                <div key={row.yr} className="flex items-center gap-3 mb-2">
                  <span className="text-[10px] text-slate-500 w-20 shrink-0">{row.yr}</span>
                  <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(row.rev / maxRev) * 100}%` }} />
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 w-12 text-right">${row.rev}k</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── PILLARS ── */}
      <section className="py-24 border-t border-slate-800/50">
        <div className="max-w-6xl mx-auto px-10">
          <div className="flex items-end justify-between mb-14 gap-8">
            <div>
              <div className="h-px w-12 bg-emerald-500 mb-4" />
              <h2 className="text-4xl font-black text-white leading-tight">Why This Investment<br />Stands Out</h2>
            </div>
            <p className="text-slate-400 text-sm max-w-xs leading-relaxed hidden md:block">
              Four structural advantages that create a durable, defensible competitive position in the region.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-px bg-slate-800/40 rounded-2xl overflow-hidden">
            {pillars.map((p) => (
              <div key={p.num} className="bg-[#030712] p-8 hover:bg-slate-900/60 transition-colors group">
                <div className="flex items-start gap-5">
                  <div className="text-4xl font-black text-emerald-500/20 font-mono group-hover:text-emerald-500/30 transition-colors leading-none">{p.num}</div>
                  <div>
                    <h3 className="text-base font-bold text-white mb-3">{p.title}</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">{p.body}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── IMAGE + IRR CALLOUT ── */}
      <div className="relative h-80 overflow-hidden">
        <img src={PLAYERS} alt="" className="w-full h-full object-cover opacity-40" style={{ filter: "saturate(0.8)" }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to right, rgba(3,7,18,1) 0%, rgba(3,7,18,0.5) 50%, rgba(3,7,18,0.85) 100%)" }} />
        <div className="absolute inset-0 flex items-center">
          <div className="max-w-6xl mx-auto px-10 w-full flex items-center justify-between">
            <div>
              <div className="text-xs text-emerald-400 font-bold tracking-widest uppercase mb-3">Financial Highlight</div>
              <div className="text-6xl font-black text-white font-mono">20.41<span className="text-emerald-400">%</span></div>
              <div className="text-slate-400 text-sm mt-2">Target Internal Rate of Return · 3-Year Da Nang POC</div>
            </div>
            <div className="hidden md:grid grid-cols-3 gap-4 text-center">
              {pl.map((row) => (
                <div key={row.yr} className="bg-slate-900/80 backdrop-blur-sm border border-slate-700/40 rounded-xl px-5 py-4">
                  <div className="text-[10px] text-slate-500 mb-2">{row.yr}</div>
                  <div className="text-lg font-black text-white font-mono">${row.rev}k</div>
                  <div className={`text-xs font-bold mt-1 ${row.net > 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {row.net > 0 ? "+" : ""}${row.net}k net
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── TERMS ── */}
      <section className="py-24 bg-slate-900/30">
        <div className="max-w-6xl mx-auto px-10">
          <div className="grid md:grid-cols-2 gap-16 items-start">
            <div>
              <div className="h-px w-12 bg-emerald-500 mb-6" />
              <h2 className="text-4xl font-black text-white mb-6">Investment Terms</h2>
              <p className="text-slate-400 text-sm leading-relaxed mb-8">
                This offer is available exclusively to wholesale / sophisticated investors as defined by the Corporations Act 2001 (Cth). 
                Please consult your financial and legal advisors before committing.
              </p>
              <div className="space-y-1">
                {terms.map((t) => (
                  <div key={t.k} className="flex items-start gap-4 py-3.5 border-b border-slate-800/60">
                    <span className="text-xs text-slate-500 w-32 shrink-0 pt-0.5">{t.k}</span>
                    <span className="text-sm text-white font-medium">{t.v}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="sticky top-24">
              <div className="bg-emerald-500/5 border border-emerald-500/15 rounded-2xl p-8">
                <div className="text-xs text-emerald-400 font-bold tracking-widest uppercase mb-6">Register Your Interest</div>
                <div className="space-y-3 mb-6">
                  <input className="w-full bg-slate-800/60 border border-slate-700/60 rounded-lg px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50" placeholder="Full Name" />
                  <input className="w-full bg-slate-800/60 border border-slate-700/60 rounded-lg px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50" placeholder="Email Address" />
                  <input className="w-full bg-slate-800/60 border border-slate-700/60 rounded-lg px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50" placeholder="Investment Amount (AUD)" />
                </div>
                <button className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3.5 rounded-lg text-sm tracking-wide transition-colors">
                  SUBMIT EXPRESSION OF INTEREST
                </button>
                <p className="text-[10px] text-slate-600 mt-4 text-center leading-relaxed">
                  Confidential · Not financial advice · Wholesale investors only
                </p>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <a className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center hover:border-slate-700 transition-colors cursor-pointer">
                  <div className="text-xs text-slate-500 mb-1">WhatsApp</div>
                  <div className="text-sm font-bold text-white">+61 427 534 959</div>
                </a>
                <a className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center hover:border-slate-700 transition-colors cursor-pointer">
                  <div className="text-xs text-slate-500 mb-1">Email</div>
                  <div className="text-xs font-bold text-white">dp@spartancapital.com.au</div>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
