const DOMAIN = "https://6696d805-98cb-4f30-bba2-d831ec9ee538-00-3exonv6931et.kirk.replit.dev";
const DRAGON = `${DOMAIN}/dragon-hero.png`;
const AERIAL = `${DOMAIN}/images/pdf/padel-aerial.png`;
const VENUE  = `${DOMAIN}/images/pdf/padel-venue.png`;
const PLAYERS = `${DOMAIN}/images/pdf/padel-players.png`;

const stats = [
  { val: "$2.5M AUD", label: "Target Raise", trend: "Active" },
  { val: "20.41%", label: "3-Yr IRR (Da Nang POC)", trend: "↑" },
  { val: "6 Courts", label: "Phase 1 Facility", trend: "Da Nang" },
  { val: "$50K min", label: "Entry Point", trend: "Wholesale" },
];

const financials = [
  { yr: "Year 1", rev: "$497k", net: "−$221k", netPos: false, note: "Ramp-up" },
  { yr: "Year 2", rev: "$657k", net: "+$536k", netPos: true,  note: "Full utilisation" },
  { yr: "Year 3", rev: "$719k", net: "+$590k", netPos: true,  note: "Optimised" },
];

const phases = [
  { n: "01", city: "Da Nang",      courts: "6 courts", time: "2025–2026", active: true },
  { n: "02", city: "Hoi An",       courts: "4 courts", time: "2026",      active: false },
  { n: "03", city: "Ho Chi Minh City", courts: "8 courts", time: "2027",  active: false },
  { n: "04", city: "Hanoi",        courts: "6 courts", time: "2027–28",   active: false },
  { n: "05", city: "ASEAN Franchise", courts: "Regional", time: "2028+",  active: false },
];

const reasons = [
  { icon: "🎾", title: "First-Mover Advantage", body: "Zero institutional padel operators in Vietnam today — the market is entirely open." },
  { icon: "📈", title: "Explosive Global Growth", body: "Padel reached 25M+ players in under 15 years and is entering Southeast Asia at inflection point." },
  { icon: "🏆", title: "Exclusive Distribution Rights", body: "Laykold premium courts (used at US & Australian Opens) — secured for Vietnam, Laos & Cambodia." },
  { icon: "💰", title: "Capital-Efficient Model", body: "$605K CapEx for 6 courts vs $5M+ for a tennis club — superior returns per dollar invested." },
];

export default function VariantA() {
  return (
    <div className="bg-slate-950 text-white font-sans antialiased">
      {/* ── NAV ── */}
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 bg-slate-950/80 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center">
            <span className="text-xs font-black text-slate-950">SC</span>
          </div>
          <span className="text-sm font-semibold tracking-wide text-white/90">Spartan Capital</span>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm text-slate-400">
          <a className="hover:text-white transition-colors">Opportunity</a>
          <a className="hover:text-white transition-colors">Financials</a>
          <a className="hover:text-white transition-colors">Rollout</a>
          <a className="hover:text-white transition-colors">Team</a>
        </nav>
        <button className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-5 py-2 rounded-full transition-colors">
          Express Interest
        </button>
      </header>

      {/* ── HERO ── */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
        <img src={DRAGON} alt="" className="absolute inset-0 w-full h-full object-cover object-center opacity-55" style={{ filter: "saturate(1.2) contrast(1.1)" }} />
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 70% at 50% 40%, rgba(2,6,23,0.3) 0%, rgba(2,6,23,0.7) 60%, rgba(2,6,23,0.97) 100%)" }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(2,6,23,1) 0%, transparent 50%)" }} />
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 50% 35% at 30% 85%, rgba(52,211,153,0.15) 0%, transparent 70%)" }} />

        <div className="relative z-10 text-center max-w-5xl mx-auto px-6">
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/25 rounded-full px-4 py-1.5 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 text-xs font-semibold tracking-widest uppercase">Capital Raise — Open Now</span>
          </div>

          <div className="text-xs font-bold tracking-[0.25em] text-emerald-400 uppercase mb-4">
            Spartan Capital Management · AFSL 514394
          </div>
          <h1 className="text-5xl md:text-7xl font-black leading-none text-white mb-3 tracking-tight">
            VTNAM Sports
          </h1>
          <p className="text-2xl md:text-3xl font-light text-emerald-400 mb-4 tracking-wide">
            Padel Tennis · Vietnam
          </p>
          <p className="text-slate-300 text-base md:text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
            Vietnam's first institutional-grade padel tennis facility — 6 courts in Da Nang, world-leading Laykold surfaces, and exclusive distribution rights across the region.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <button className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-8 py-3.5 rounded-full text-sm transition-all shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40">
              Express Interest
            </button>
            <button className="border border-white/20 hover:border-white/40 text-white font-semibold px-8 py-3.5 rounded-full text-sm transition-all backdrop-blur-sm hover:bg-white/5">
              View Pitch Deck →
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto">
            {stats.map((s) => (
              <div key={s.val} className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5 hover:border-emerald-500/30 transition-colors group">
                <div className="text-2xl md:text-3xl font-black text-white mb-1 font-mono">{s.val}</div>
                <div className="text-xs text-slate-400 leading-snug">{s.label}</div>
                <div className="mt-2 text-[10px] text-emerald-400 font-semibold">{s.trend}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-slate-500">
          <span className="text-xs">Scroll to explore</span>
          <div className="w-px h-10 bg-gradient-to-b from-slate-500 to-transparent" />
        </div>
      </section>

      {/* ── WHY NOW ── */}
      <section className="py-24 bg-slate-950">
        <div className="max-w-6xl mx-auto px-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-px bg-emerald-500" />
            <span className="text-emerald-400 text-xs font-bold tracking-widest uppercase">The Opportunity</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-14 max-w-2xl leading-tight">
            Why Padel? Why Vietnam? Why Now?
          </h2>
          <div className="grid md:grid-cols-2 gap-5">
            {reasons.map((r) => (
              <div key={r.title} className="bg-slate-900 border border-slate-800 rounded-2xl p-7 hover:border-emerald-500/20 transition-colors group">
                <div className="text-3xl mb-4">{r.icon}</div>
                <h3 className="text-lg font-bold text-white mb-2">{r.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{r.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── VENUE IMAGE STRIP ── */}
      <div className="relative h-72 overflow-hidden">
        <img src={AERIAL} alt="Padel venue" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-transparent to-slate-950" />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-transparent to-slate-950" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-5xl font-black text-emerald-400 font-mono">20.41%</div>
            <div className="text-slate-300 text-sm mt-1">3-Year IRR · Da Nang POC</div>
          </div>
        </div>
      </div>

      {/* ── FINANCIALS ── */}
      <section className="py-24 bg-slate-950">
        <div className="max-w-6xl mx-auto px-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-px bg-emerald-500" />
            <span className="text-emerald-400 text-xs font-bold tracking-widest uppercase">Financial Projections</span>
          </div>
          <h2 className="text-4xl font-black text-white mb-12">3-Year P&L Summary</h2>

          <div className="grid md:grid-cols-3 gap-6 mb-10">
            {financials.map((f) => (
              <div key={f.yr} className="bg-slate-900 border border-slate-800 rounded-2xl p-7">
                <div className="text-xs text-slate-500 font-semibold uppercase tracking-wide mb-4">{f.note}</div>
                <div className="text-2xl font-black text-white mb-5">{f.yr}</div>
                <div className="space-y-3">
                  <div>
                    <div className="text-xs text-slate-500 mb-1">Revenue</div>
                    <div className="text-xl font-bold text-emerald-400">{f.rev}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">Net Profit</div>
                    <div className={`text-xl font-bold ${f.netPos ? "text-green-400" : "text-rose-400"}`}>{f.net}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="text-xs text-emerald-400 font-bold tracking-widest uppercase mb-2">Investment Highlight</div>
              <div className="text-3xl font-black text-white">$604,931 <span className="text-slate-400 text-xl font-normal">CapEx</span></div>
              <div className="text-slate-400 text-sm mt-1">6-court Da Nang facility — Phase 1</div>
            </div>
            <div className="text-right">
              <div className="text-5xl font-black text-emerald-400 font-mono">20.41%</div>
              <div className="text-slate-400 text-sm">Target IRR · 3-Year Horizon</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── ROLLOUT ── */}
      <section className="py-24 bg-slate-900">
        <div className="max-w-6xl mx-auto px-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-px bg-emerald-500" />
            <span className="text-emerald-400 text-xs font-bold tracking-widest uppercase">Growth Strategy</span>
          </div>
          <h2 className="text-4xl font-black text-white mb-12">5-Phase National Rollout</h2>

          <div className="space-y-3">
            {phases.map((p) => (
              <div
                key={p.n}
                className={`flex items-center gap-6 rounded-2xl p-5 border transition-colors ${
                  p.active
                    ? "bg-emerald-500/10 border-emerald-500/30"
                    : "bg-slate-950 border-slate-800"
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black shrink-0 ${
                  p.active ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-500"
                }`}>{p.n}</div>
                <div className="flex-1">
                  <div className="font-bold text-white">{p.city}</div>
                  <div className="text-slate-400 text-sm">{p.courts}</div>
                </div>
                <div className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  p.active ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-500"
                }`}>{p.time}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 bg-slate-950">
        <div className="max-w-3xl mx-auto px-8 text-center">
          <div className="text-xs text-emerald-400 font-bold tracking-widest uppercase mb-6">Wholesale Investors Only</div>
          <h2 className="text-5xl font-black text-white mb-5">Ready to Invest?</h2>
          <p className="text-slate-400 text-lg mb-8 max-w-xl mx-auto">Minimum $50,000 AUD · Equity structure · 3–5 year exit horizon</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
            <button className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-10 py-4 rounded-full text-sm transition-all shadow-lg shadow-emerald-500/20">
              Express Interest
            </button>
            <button className="border border-slate-700 hover:border-slate-500 text-slate-300 font-semibold px-10 py-4 rounded-full text-sm transition-all">
              dp@spartancapital.com.au
            </button>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center border-t border-slate-800 pt-10">
            {[
              { label: "Email", val: "dp@spartancapital.com.au" },
              { label: "WhatsApp", val: "+61 427 534 959" },
              { label: "Zalo", val: "+84 077 690 1763" },
            ].map((c) => (
              <div key={c.label}>
                <div className="text-xs text-slate-500 mb-1">{c.label}</div>
                <div className="text-sm text-white font-medium">{c.val}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
