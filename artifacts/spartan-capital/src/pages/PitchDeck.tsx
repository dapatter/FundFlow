import { useState, useEffect, useCallback, useRef } from "react";
import { useLocation, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { X, ChevronLeft, ChevronRight, TrendingUp, Globe2, Target, Zap, Users, Activity, ArrowUpRight } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from "recharts";

const SLIDES = [
  {
    id: 0,
    label: "Title",
    bg: "from-slate-950 via-emerald-950 to-slate-950",
    image: "/dragon-hero.png",
  },
  { id: 1, label: "Opportunity", bg: "from-slate-950 via-blue-950 to-slate-950", image: "/images/pdf/padel-players.png" },
  { id: 2, label: "Market", bg: "from-slate-950 via-indigo-950 to-slate-950", image: "/images/pdf/padel-aerial.png" },
  { id: 3, label: "Business Model", bg: "from-slate-950 via-violet-950 to-slate-950", image: "/images/pdf/padel-court-action.png" },
  { id: 4, label: "POC Site", bg: "from-slate-950 via-teal-950 to-slate-950", image: "/images/pdf/padel-venue.png" },
  { id: 5, label: "Financials", bg: "from-slate-950 via-green-950 to-slate-950" },
  { id: 6, label: "Rollout", bg: "from-slate-950 via-cyan-950 to-slate-950", image: "/images/pdf/padel-aerial.png" },
  { id: 7, label: "Investment Terms", bg: "from-slate-950 via-amber-950 to-slate-950", image: "/images/pdf/padel-court-action.png" },
  { id: 8, label: "Team", bg: "from-slate-950 via-rose-950 to-slate-950" },
  { id: 9, label: "Call to Action", bg: "from-slate-950 via-emerald-950 to-slate-950", image: "/dragon-hero.png" },
];

const financialData = [
  { year: "Year 1", revenue: 497, net: -221 },
  { year: "Year 2", revenue: 657, net: 536 },
  { year: "Year 3", revenue: 719, net: 590 },
];

function TitleSlide() {
  return (
    <div className="relative flex flex-col items-center justify-center h-full text-center px-8 w-full">
      {/* Decorative diagonal stripe */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[300px] bg-emerald-500/5 -rotate-12 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[1px] bg-emerald-500/20 -rotate-12" />
      </div>

      <div className="relative z-10 space-y-6 max-w-5xl">
        <div className="inline-block border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 rounded-full mb-4">
          <p className="text-emerald-400 font-bold tracking-widest text-xs uppercase">Spartan Capital Management</p>
        </div>
        <h1 className="text-6xl md:text-8xl lg:text-[8rem] font-black text-white leading-none tracking-tight drop-shadow-2xl">
          VTNAM<br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">SPORTS</span>
        </h1>
        <p className="text-2xl md:text-3xl text-emerald-100/70 font-light tracking-wide">Padel Tennis · Vietnam</p>
      </div>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 w-full max-w-4xl">
        {[
          { val: "$2.5M", label: "Target Raise", color: "from-emerald-400 to-emerald-200" },
          { val: "20.41%", label: "IRR (3-Year)", color: "from-white to-emerald-100" },
          { val: "6", label: "Courts (Da Nang POC)", color: "from-teal-400 to-teal-200" },
        ].map((s) => (
          <div key={s.label} className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8 relative overflow-hidden group hover:border-emerald-500/50 transition-colors">
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <p className={`text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-br ${s.color} drop-shadow-md`}>{s.val}</p>
            <p className="text-emerald-500/60 font-mono text-xs uppercase tracking-widest mt-4 font-semibold">{s.label}</p>
          </div>
        ))}
      </div>
      
      <div className="relative z-10 mt-16 pt-8 border-t border-white/10 w-full max-w-md">
        <p className="text-white/40 text-[10px] font-mono leading-relaxed uppercase tracking-wider">
          Confidential Information<br/>
          For Accredited & Wholesale Investors Only<br/>
          Not Financial Advice
        </p>
      </div>
    </div>
  );
}

function OpportunitySlide() {
  return (
    <div className="flex flex-col justify-center h-full px-8 md:px-16 max-w-6xl mx-auto w-full">
      <div className="grid lg:grid-cols-5 gap-12 items-center">
        <div className="lg:col-span-2 space-y-6">
          <p className="text-blue-400 font-bold tracking-widest text-sm uppercase flex items-center gap-3">
            <span className="w-8 h-px bg-blue-400" /> The Opportunity
          </p>
          <h2 className="text-5xl md:text-7xl font-black text-white leading-tight">
            The World's<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">Fastest<br/>Growing</span><br/>
            Sport.
          </h2>
          <div className="pt-8">
            <p className="text-[5rem] font-black text-white leading-none tracking-tighter drop-shadow-lg">25M<span className="text-blue-500">+</span></p>
            <p className="text-blue-200/60 font-mono text-sm uppercase tracking-widest mt-2">Active Players Globally</p>
          </div>
        </div>

        <div className="lg:col-span-3 grid sm:grid-cols-2 gap-6">
          {[
            {
              title: "Explosive Growth",
              body: "From 0 to 25 million players in under 15 years. Established in 90+ countries with no signs of slowing down.",
              Icon: TrendingUp
            },
            {
              title: "€3.7B Market",
              body: "Europe's padel market forecasts €3.7B by 2027. Southeast Asia sits at the exact inflection point Europe did in 2015.",
              Icon: Globe2
            },
            {
              title: "First-Mover Edge",
              body: "Zero institutional operators in Vietnam today. Perfect demographic alignment: young, affluent, and sport-obsessed.",
              Icon: Target
            },
            {
              title: "High Yield, Low CapEx",
              body: "A 6-court facility requires ~$605K vs $5M+ for a tennis club—delivering vastly superior utilisation and yields.",
              Icon: Zap
            },
          ].map((c) => (
            <div key={c.title} className="bg-slate-900/50 backdrop-blur-xl border border-white/5 border-t-blue-500/50 rounded-2xl p-8 hover:bg-slate-800/50 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-6">
                <c.Icon className="w-6 h-6 text-blue-400" />
              </div>
              <p className="text-xl font-bold text-white mb-3">{c.title}</p>
              <p className="text-blue-100/50 text-sm leading-relaxed">{c.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MarketSlide() {
  return (
    <div className="flex flex-col justify-center h-full px-8 md:px-16 max-w-6xl mx-auto w-full">
      <div className="mb-12">
        <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-indigo-500/10 border border-indigo-500/30 mb-6">
          <div className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
          <span className="text-indigo-300 font-bold tracking-widest text-xs uppercase">Vietnam Market</span>
        </div>
        <h2 className="text-5xl md:text-6xl font-black text-white">Why Da Nang,<br /><span className="text-indigo-400">Why Now?</span></h2>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        {[
          { stat: "100M+", label: "Population", sub: "Median age 30 — sport-active demographic" },
          { stat: "$3,800", label: "GDP/Capita", sub: "Growing 6–7% annually since 2015" },
          { stat: "3.5M", label: "Da Nang Visitors", sub: "Per year — 30% international tourists" },
          { stat: "12%", label: "Sports Growth", sub: "Participation YoY in urban Vietnam" },
          { stat: "0", label: "Competitors", sub: "No institutional operators nationally", highlight: true },
          { stat: "Top 3", label: "APAC Investment", sub: "World Bank Doing Business Index" },
        ].map((s) => (
          <div key={s.label} className={`relative overflow-hidden rounded-2xl p-8 backdrop-blur-md transition-all ${
            s.highlight 
              ? "bg-gradient-to-br from-amber-500/20 to-amber-900/20 border border-amber-500/50 ring-1 ring-amber-500/20" 
              : "bg-white/5 border border-indigo-500/20"
          }`}>
            {s.highlight && <div className="absolute -top-4 -right-4 p-4 opacity-20"><Target className="w-32 h-32 text-amber-400" /></div>}
            <div className="relative z-10">
              <p className={`text-5xl font-black mb-2 ${s.highlight ? "text-amber-400 drop-shadow-md" : "text-indigo-400"}`}>{s.stat}</p>
              <p className="font-bold text-white text-lg tracking-wide">{s.label}</p>
              <p className="text-white/50 text-sm mt-2 font-medium leading-relaxed">{s.sub}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BusinessModelSlide() {
  return (
    <div className="flex flex-col justify-center h-full px-8 md:px-16 max-w-6xl mx-auto w-full">
      <div className="flex flex-col lg:flex-row gap-12 lg:items-end mb-12">
        <div className="flex-1">
          <p className="text-violet-400 font-bold tracking-widest text-sm uppercase flex items-center gap-3 mb-4">
            <span className="w-8 h-px bg-violet-400" /> Business Model
          </p>
          <h2 className="text-5xl md:text-6xl font-black text-white">6 Revenue <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-300">Streams</span></h2>
        </div>
        <div className="bg-violet-500/10 border border-violet-500/30 rounded-2xl p-6 lg:w-80 backdrop-blur-md">
          <p className="text-violet-200/60 text-xs font-mono uppercase mb-2">Core Driver Metric</p>
          <p className="text-4xl font-black text-white">$15–25</p>
          <p className="text-violet-300 text-sm font-medium mt-1">Peak Court Hire Yield / Hour</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[
          { num: "01", title: "Court Hire", desc: "Pay-per-hour bookings — primary revenue driver at peak rates." },
          { num: "02", title: "Memberships", desc: "Monthly/annual passes providing a predictable recurring base." },
          { num: "03", title: "Coaching", desc: "Group & private lessons, youth academy programs." },
          { num: "04", title: "Tournaments", desc: "Entry fees, sponsorships, and corporate day events." },
          { num: "05", title: "F&B / Retail", desc: "On-site café, pro-shop equipment & apparel sales." },
          { num: "06", title: "Franchising", desc: "Phase 2+ — licensing the brand & playbook to local operators." },
        ].map((s) => (
          <div key={s.num} className="group relative overflow-hidden bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-violet-900/20 hover:border-violet-500/40 transition-all">
            <div className="absolute -right-4 -bottom-8 text-8xl font-black text-white/5 group-hover:text-violet-500/10 transition-colors pointer-events-none select-none">
              {s.num}
            </div>
            <div className="relative z-10">
              <div className="w-10 h-10 bg-violet-500/20 text-violet-300 font-black rounded-lg flex items-center justify-center mb-4 text-sm">
                {s.num}
              </div>
              <p className="text-xl font-bold text-white mb-2">{s.title}</p>
              <p className="text-white/50 text-sm leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function POCSlide() {
  const capex = [
    { item: "Court Construction (6)", cost: "$318,200", pct: 52 },
    { item: "Building / Shell", cost: "$120,000", pct: 20 },
    { item: "Fit-out & Equipment", cost: "$85,000", pct: 14 },
    { item: "Working Capital & Cont.", cost: "$46,731", pct: 8 },
    { item: "F&B Setup", cost: "$35,000", pct: 6 },
  ];

  return (
    <div className="flex flex-col justify-center h-full px-8 md:px-16 max-w-6xl mx-auto w-full">
      <div className="text-center mb-12">
        <p className="text-teal-400 font-bold tracking-widest text-sm uppercase mb-4">Phase 1 — Proof of Concept</p>
        <h2 className="text-5xl md:text-6xl font-black text-white mb-8">Da Nang <span className="text-teal-400">6-Court Facility</span></h2>
        
        <div className="inline-block bg-teal-950/40 border border-teal-500/30 rounded-3xl px-12 py-6 backdrop-blur-xl">
          <p className="text-teal-200/60 font-mono text-sm uppercase tracking-widest mb-2">Total Estimated CapEx</p>
          <p className="text-6xl md:text-[5rem] font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-emerald-200 tracking-tighter drop-shadow-xl">
            $604,931
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-16">
        <div className="space-y-6">
          <h3 className="text-white font-bold text-xl flex items-center gap-3 mb-6">
            <span className="w-2 h-6 bg-teal-500 rounded-full" /> CapEx Breakdown
          </h3>
          <div className="space-y-5">
            {capex.map((r) => (
              <div key={r.item} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-white/80 font-medium">{r.item}</span>
                  <span className="text-teal-300 font-bold">{r.cost}</span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-teal-600 to-teal-400 rounded-full" style={{ width: `${r.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-white font-bold text-xl flex items-center gap-3 mb-6">
            <span className="w-2 h-6 bg-teal-500 rounded-full" /> Site Specifications
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { k: "Location", v: "Da Nang, Vietnam", icon: Globe2 },
              { k: "Courts", v: "6 panoramic glass", icon: Target },
              { k: "Capacity", v: "2,160 hrs/month", icon: Users },
              { k: "Target Utilisation", v: "60% peak / 40% off", icon: Activity },
              { k: "Operating Hours", v: "6am – 11pm daily", icon: Zap },
              { k: "FX Rate", v: "1 USD = 26,322 VND", icon: TrendingUp },
            ].map((r) => (
              <div key={r.k} className="bg-white/5 border border-white/10 rounded-xl p-5 flex gap-4 items-start">
                <div className="mt-0.5"><r.icon className="w-5 h-5 text-teal-500/70" /></div>
                <div>
                  <p className="text-white/40 text-xs font-mono uppercase mb-1">{r.k}</p>
                  <p className="text-white font-semibold text-sm leading-tight">{r.v}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function FinancialsSlide() {
  return (
    <div className="flex flex-col justify-center h-full px-8 md:px-16 max-w-6xl mx-auto w-full">
      <div className="flex flex-col lg:flex-row gap-8 lg:items-end mb-10">
        <div className="flex-1">
          <p className="text-green-400 font-bold tracking-widest text-sm uppercase flex items-center gap-3 mb-4">
            <span className="w-8 h-px bg-green-400" /> Financial Projections
          </p>
          <h2 className="text-5xl md:text-6xl font-black text-white">3-Year <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-300">P&amp;L Summary</span></h2>
        </div>
        <div className="bg-gradient-to-br from-green-500/20 to-emerald-900/40 border border-green-500/40 rounded-3xl p-6 lg:w-80 backdrop-blur-xl shadow-2xl shadow-green-900/20">
          <p className="text-green-300/80 text-xs font-mono uppercase mb-2">3-Year IRR (Da Nang POC)</p>
          <p className="text-5xl font-black text-white drop-shadow-md">20.41%</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-8 items-stretch">
        <div className="lg:col-span-3 h-[400px] bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={financialData} barGap={8} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity={1} />
                  <stop offset="100%" stopColor="#059669" stopOpacity={0.8} />
                </linearGradient>
                <linearGradient id="netGradPos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6ee7b7" stopOpacity={1} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0.6} />
                </linearGradient>
                <linearGradient id="netGradNeg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f87171" stopOpacity={1} />
                  <stop offset="100%" stopColor="#dc2626" stopOpacity={0.6} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis dataKey="year" tick={{ fill: "#9ca3af", fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} dy={10} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}k`} />
              <Tooltip
                cursor={{ fill: "#ffffff05" }}
                contentStyle={{ background: "#022c22", border: "1px solid #059669", borderRadius: 12, boxShadow: "0 10px 25px -5px rgba(0,0,0,0.5)" }}
                labelStyle={{ color: "#a7f3d0", fontWeight: 'bold', marginBottom: 4 }}
                itemStyle={{ fontWeight: 600 }}
                formatter={(v: any) => [`$${v}k`]}
              />
              <ReferenceLine y={0} stroke="#475569" strokeWidth={2} />
              <Bar dataKey="revenue" name="Revenue" fill="url(#revGrad)" radius={[6, 6, 0, 0]} maxBarSize={60} />
              <Bar dataKey="net" name="Net Profit" radius={[6, 6, 0, 0]} maxBarSize={60}>
                {financialData.map((entry, index) => (
                  <Cell key={index} fill={entry.net < 0 ? "url(#netGradNeg)" : "url(#netGradPos)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="lg:col-span-2 flex flex-col justify-between space-y-4">
          {[
            { yr: "Year 1", rev: "$497k", net: "−$221k", note: "CapEx + ramp-up year", positive: false },
            { yr: "Year 2", rev: "$657k", net: "$536k", note: "Full utilisation achieved", positive: true },
            { yr: "Year 3", rev: "$719k", net: "$590k", note: "Optimised operations", positive: true },
          ].map((r) => (
            <div key={r.yr} className="bg-white/5 border border-white/10 rounded-2xl p-6 flex-1 flex flex-col justify-center">
              <div className="flex items-center justify-between mb-4">
                <p className="text-white font-black text-xl">{r.yr}</p>
                <div className={`text-xs font-mono px-2 py-1 rounded-md ${r.positive ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                  {r.positive ? 'PROFIT' : 'INVESTMENT'}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-white/40 text-xs font-mono uppercase mb-1">Revenue</p>
                  <p className="text-white font-black text-2xl">{r.rev}</p>
                </div>
                <div>
                  <p className="text-white/40 text-xs font-mono uppercase mb-1">Net Profit</p>
                  <p className={`font-black text-2xl ${r.positive ? 'text-green-400' : 'text-red-400'}`}>{r.net}</p>
                </div>
              </div>
              <p className="text-white/40 text-sm mt-4 pt-4 border-t border-white/5">{r.note}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RolloutSlide() {
  const phases = [
    { phase: "Phase 1", title: "Da Nang POC", timeline: "2025–2026", courts: "6", desc: "Prove the model, establish brand, generate cash flow", active: true },
    { phase: "Phase 2", title: "Hoi An", timeline: "2026", courts: "4", desc: "Sister site 30km south, leverage Da Nang learnings", active: false },
    { phase: "Phase 3", title: "Ho Chi Minh", timeline: "2027", courts: "8", desc: "Enter Vietnam's largest market — 10M urban population", active: false },
    { phase: "Phase 4", title: "Hanoi", timeline: "2027–2028", courts: "6", desc: "Capital city, government & corporate membership focus", active: false },
    { phase: "Phase 5", title: "Franchising", timeline: "2028+", courts: "∞", desc: "License brand & operations playbook across ASEAN", active: false },
  ];

  return (
    <div className="flex flex-col justify-center h-full px-8 md:px-16 max-w-7xl mx-auto w-full">
      <div className="mb-16">
        <p className="text-cyan-400 font-bold tracking-widest text-sm uppercase flex items-center gap-3 mb-4">
          <span className="w-8 h-px bg-cyan-400" /> Growth Strategy
        </p>
        <h2 className="text-5xl md:text-6xl font-black text-white">5-Phase <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-300">National Rollout</span></h2>
      </div>

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute top-24 left-0 right-0 h-1 bg-white/10 hidden lg:block rounded-full" />
        <div className="absolute top-24 left-0 w-1/5 h-1 bg-gradient-to-r from-cyan-500 to-cyan-300 hidden lg:block rounded-full shadow-[0_0_15px_rgba(34,211,238,0.5)]" />

        <div className="grid lg:grid-cols-5 gap-6">
          {phases.map((p) => (
            <div key={p.phase} className={`relative flex flex-col ${p.active ? 'opacity-100' : 'opacity-60 hover:opacity-100 transition-opacity'}`}>
              <div className="hidden lg:flex justify-center mb-8 relative z-10">
                <div className={`w-8 h-8 rounded-full border-4 flex items-center justify-center ${p.active ? 'bg-cyan-500 border-slate-900 shadow-[0_0_20px_rgba(34,211,238,0.8)]' : 'bg-slate-800 border-slate-700'}`}>
                  <div className={`w-2 h-2 rounded-full ${p.active ? 'bg-white' : 'bg-transparent'}`} />
                </div>
              </div>
              
              <div className={`flex-1 bg-white/5 border rounded-2xl p-6 relative overflow-hidden ${p.active ? 'border-cyan-500/50 shadow-lg shadow-cyan-900/20' : 'border-white/10'}`}>
                {p.active && <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/10 to-transparent pointer-events-none" />}
                
                <p className={`text-xs font-mono font-bold uppercase tracking-widest mb-2 ${p.active ? 'text-cyan-400' : 'text-white/40'}`}>
                  {p.timeline}
                </p>
                <p className="text-2xl font-black text-white mb-1">{p.title}</p>
                <p className={`text-sm font-semibold mb-6 ${p.active ? 'text-cyan-200' : 'text-white/60'}`}>{p.phase}</p>
                
                <div className="flex items-end gap-2 mb-4">
                  <span className="text-5xl font-black text-white/10 absolute bottom-4 right-4 pointer-events-none">
                    {p.courts}
                  </span>
                  <span className={`text-3xl font-black ${p.active ? 'text-cyan-400' : 'text-white/80'}`}>{p.courts}</span>
                  <span className="text-white/40 text-xs font-mono uppercase mb-1">Courts</span>
                </div>
                
                <p className="text-white/60 text-sm leading-relaxed relative z-10">{p.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function InvestmentTermsSlide() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  return (
    <div className="flex flex-col justify-center h-full px-8 md:px-16 max-w-6xl mx-auto w-full">
      <div className="mb-12">
        <p className="text-amber-400 font-bold tracking-widest text-sm uppercase flex items-center gap-3 mb-4">
          <span className="w-8 h-px bg-amber-400" /> Investment Terms
        </p>
        <h2 className="text-5xl md:text-6xl font-black text-white">How to <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-200">Participate</span></h2>
      </div>

      <div className="grid lg:grid-cols-2 gap-12 items-start">
        <div className="bg-[#0f172a]/80 backdrop-blur-xl border border-slate-700 rounded-3xl p-8 shadow-2xl">
          <h3 className="text-white/40 font-mono text-sm uppercase tracking-widest mb-8 border-b border-white/10 pb-4">Offer Structure</h3>
          <div className="space-y-6">
            {[
              { k: "Entity", v: "VTNAM Sports Management LLC" },
              { k: "Structure", v: "Equity (Ordinary Shares)" },
              { k: "Total Raise", v: "$2,500,000 AUD" },
              { k: "Minimum Investment", v: "$50,000 AUD", highlight: true },
              { k: "Target IRR", v: "20.41% (3-year, POC)" },
              { k: "Exit Horizon", v: "3–5 years (Trade Sale)" },
            ].map((r) => (
              <div key={r.k} className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                <span className="text-slate-400 text-sm">{r.k}</span>
                <span className={`text-base font-semibold ${r.highlight ? 'text-amber-400' : 'text-white'}`}>{r.v}</span>
              </div>
            ))}
          </div>
          
          <div className="mt-10 bg-amber-500/10 border border-amber-500/20 rounded-xl p-5 flex items-start gap-4">
            <div className="p-2 bg-amber-500/20 rounded-full mt-0.5"><Zap className="w-4 h-4 text-amber-400" /></div>
            <div>
              <p className="text-amber-400 font-bold text-sm tracking-wide">Wholesale Investors Only</p>
              <p className="text-amber-200/60 text-xs mt-1.5 leading-relaxed">Available to wholesale/sophisticated investors under the Corporations Act 2001 (Cth).</p>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <h3 className="text-white/40 font-mono text-sm uppercase tracking-widest border-b border-white/10 pb-4">Use of Funds</h3>
          <div className="space-y-6">
            {[
              { item: "Site Construction & Fit-out", pct: 36, val: "36%" },
              { item: "Equipment & Courts", pct: 27, val: "27%" },
              { item: "Operations & Working Capital", pct: 18, val: "18%" },
              { item: "Marketing & Launch", pct: 10, val: "10%" },
              { item: "Legal & Contingency", pct: 9, val: "9%" },
            ].map((r, i) => (
              <div key={r.item} className="space-y-2">
                <div className="flex justify-between items-end">
                  <span className="text-white/90 text-sm font-medium">{r.item}</span>
                  <span className="text-amber-400 text-lg font-black">{r.val}</span>
                </div>
                <div className="h-3 bg-white/5 rounded-full overflow-hidden border border-white/5">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-600 to-amber-400 rounded-full transition-all duration-1000 ease-out" 
                    style={{ width: mounted ? `${r.pct}%` : "0%", transitionDelay: `${i * 100}ms` }} 
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TeamSlide() {
  return (
    <div className="flex flex-col justify-center h-full px-8 md:px-16 max-w-7xl mx-auto w-full">
      <div className="mb-12 text-center md:text-left">
        <p className="text-rose-400 font-bold tracking-widest text-sm uppercase flex items-center justify-center md:justify-start gap-3 mb-4">
          <span className="w-8 h-px bg-rose-400" /> The Team
        </p>
        <h2 className="text-5xl md:text-6xl font-black text-white">People Behind <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-pink-300">the Vision</span></h2>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {[
          {
            name: "Darren Patterson",
            role: "Founder & Managing Director",
            firm: "Spartan Capital Management",
            initials: "DP",
            bio: "25+ years in capital markets and alternative investments. Extensive Southeast Asia networks. Led multiple cross-border capital raises across APAC.",
            email: "contact@spartancapital.com.au",
          },
          {
            name: "VTNAM Operations",
            role: "On-Ground Vietnam Team",
            firm: "VTNAM Sports Management",
            initials: "VN",
            bio: "Local management with deep connections in Da Nang real estate, hospitality, and sports administration. Navigates licensing and regulatory requirements.",
          },
          {
            name: "MDK Law",
            role: "Australian & Vietnamese Counsel",
            firm: "Legal & Compliance",
            initials: "MD",
            url: "https://mdlf.vn/",
            bio: "Vietnamese law firm handling corporate structuring, FDI licensing, and ongoing compliance obligations for the VTNAM entity.",
          },
          {
            name: "Advisory Board",
            role: "Sport & Hospitality Advisors",
            firm: "APAC Region",
            initials: "AB",
            bio: "Senior advisors from professional padel circuit, Vietnamese tourism sector, and ASEAN PE community. Introductions available upon request.",
          },
        ].map((p) => (
          <div key={p.name} className="group bg-white/5 border border-white/10 hover:border-rose-500/30 hover:bg-white/[0.07] rounded-3xl p-8 transition-all relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">{p.name}</h3>
                <div className="inline-flex items-center px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-bold tracking-wide">
                  {p.role}
                </div>
              </div>
              <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white/40 font-black text-lg shadow-inner shrink-0">
                {p.initials}
              </div>
            </div>

            <p className="text-white/60 text-sm leading-relaxed mb-8 min-h-[60px]">{p.bio}</p>

            <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 relative z-10">
              <span className="text-white/40 text-xs font-mono uppercase tracking-widest">{p.firm}</span>
              {p.email && (
                <a href={`mailto:${p.email}`} className="flex items-center gap-1.5 text-rose-400 hover:text-rose-300 text-sm font-bold transition-colors">
                  Contact <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
              {p.url && (
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-rose-400 hover:text-rose-300 text-sm font-bold transition-colors">
                  Visit Site <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CTASlide({ onClose }: { onClose: () => void }) {
  return (
    <div className="relative flex flex-col items-center justify-center h-full text-center px-8 w-full max-w-6xl mx-auto">
      {/* Decorative Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/10 blur-[100px] rounded-full pointer-events-none z-0" />
      
      <div className="relative z-10 mb-12">
        <p className="text-emerald-400 font-bold tracking-widest text-sm uppercase mb-6">Ready to Invest?</p>
        <h2 className="text-7xl md:text-[6rem] font-black text-white mb-6 tracking-tighter drop-shadow-2xl">
          Let's <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">Talk.</span>
        </h2>
        <p className="text-emerald-100/60 text-xl max-w-2xl mx-auto leading-relaxed">
          Accepting expressions of interest from wholesale investors. <span className="text-white font-semibold">Minimum $50,000 AUD.</span> Complete the enquiry form to begin.
        </p>
      </div>

      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full mb-12">
        {[
          { label: "Website", val: "vtnamsports.com", url: "https://vtnamsports.spartancapital.com.au" },
          { label: "Email", val: "contact@spartancapital.com.au", url: "mailto:contact@spartancapital.com.au" },
          { label: "WhatsApp", val: "+61 427 534 959", url: "https://wa.me/61427534959" },
          { label: "Zalo (Vietnam)", val: "+84 077 690 1763", url: "https://zalo.me/840776901763" },
        ].map((c) => (
          <a key={c.label} href={c.url} target="_blank" rel="noopener noreferrer" className="group bg-white/5 border border-white/10 hover:bg-white/10 hover:border-emerald-500/50 rounded-2xl p-6 transition-all flex flex-col items-center justify-center text-center">
            <p className="text-white/40 text-xs font-mono uppercase tracking-widest mb-3">{c.label}</p>
            <p className="text-emerald-400 font-bold text-base md:text-lg group-hover:text-emerald-300 transition-colors flex items-center gap-2">
              {c.val}
            </p>
            {c.label === "Zalo (Vietnam)" && (
              <span
                role="link"
                tabIndex={0}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); window.location.href = "tel:+84325984688"; }}
                className="mt-2 text-white/70 text-sm hover:text-emerald-300 transition-colors cursor-pointer"
                data-testid="link-phone-vietnam"
              >
                Phone: +84 325 984 688
              </span>
            )}
          </a>
        ))}
      </div>

      <div className="relative z-10 flex flex-col sm:flex-row gap-6 w-full max-w-3xl mx-auto justify-center">
        <Button onClick={onClose} size="lg" className="h-16 text-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-10 rounded-xl transition-all shadow-[0_0_30px_rgba(16,185,129,0.3)] hover:shadow-[0_0_40px_rgba(16,185,129,0.5)] hover:-translate-y-1">
          Back to Landing Page
        </Button>
        <div className="flex gap-4">
          <Button
            size="lg"
            variant="outline"
            className="flex-1 h-16 text-base border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300 font-bold rounded-xl transition-all"
            onClick={() => {
              const anchor = document.createElement("a");
              anchor.href = "/api/download/deck";
              anchor.download = "Vietnam-Padel-Investment-Deck.pdf";
              anchor.click();
            }}
          >
            Download PDF
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="flex-1 h-16 text-base border-white/20 text-white hover:bg-white/10 hover:text-white font-bold rounded-xl transition-all"
            onClick={() => { window.location.href = "/apply"; }}
          >
            Apply Now
          </Button>
        </div>
      </div>

      <p className="relative z-10 text-white/30 text-xs font-mono max-w-2xl mx-auto mt-16 leading-relaxed uppercase tracking-widest text-center">
        Information purposes only. Past performance is not a reliable indicator of future performance. Not financial advice.
      </p>
    </div>
  );
}

const slideComponents = [
  TitleSlide,
  OpportunitySlide,
  MarketSlide,
  BusinessModelSlide,
  POCSlide,
  FinancialsSlide,
  RolloutSlide,
  InvestmentTermsSlide,
  TeamSlide,
];

export default function PitchDeck() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const [current, setCurrent] = useState(0);
  const [authState, setAuthState] = useState<"loading" | "verified">("loading");
  const [sseEpoch, setSseEpoch] = useState(0);
  const total = SLIDES.length;

  const tokenRef = useRef<string | null>(null);
  const slideEntryTimeRef = useRef<number>(Date.now());
  const currentRef = useRef<number>(0);

  const logSlideView = useCallback((slideIndex: number, timeSpentSeconds: number) => {
    const token = tokenRef.current;
    if (!token) return;
    fetch("/api/pitch-deck/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, slideIndex, timeSpentSeconds }),
    }).catch(() => {});
  }, []);

  const next = useCallback(() => setCurrent((c) => Math.min(c + 1, total - 1)), [total]);
  const prev = useCallback(() => setCurrent((c) => Math.max(c - 1, 0)), []);
  const close = useCallback(() => setLocation("/"), [setLocation]);

  useEffect(() => {
    const params = new URLSearchParams(search);
    const token = params.get("token");
    if (!token) {
      setLocation("/");
      return;
    }
    fetch(`/api/pitch-deck/verify?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.valid) {
          tokenRef.current = token;
          slideEntryTimeRef.current = Date.now();
          currentRef.current = 0;
          setAuthState("verified");
        } else if (data.expired) {
          setLocation("/?linkExpired=1");
        } else {
          setLocation("/");
        }
      })
      .catch(() => {
        setLocation("/");
      });
  }, [search, setLocation]);

  useEffect(() => {
    if (authState !== "verified") return;
    const prevSlide = currentRef.current;
    if (prevSlide !== current) {
      if (document.visibilityState !== "hidden") {
        const timeSpent = Math.round((Date.now() - slideEntryTimeRef.current) / 1000);
        logSlideView(prevSlide, timeSpent);
      }
      slideEntryTimeRef.current = Date.now();
      currentRef.current = current;
    }
  }, [current, authState, logSlideView]);

  useEffect(() => {
    if (authState !== "verified") return;
    return () => {
      const timeSpent = Math.round((Date.now() - slideEntryTimeRef.current) / 1000);
      logSlideView(currentRef.current, timeSpent);
    };
  }, [authState, logSlideView]);

  useEffect(() => {
    if (authState !== "verified") return;

    const unloadingRef = { current: false };

    const sendBeaconView = () => {
      const token = tokenRef.current;
      if (!token) return;
      const timeSpent = Math.round((Date.now() - slideEntryTimeRef.current) / 1000);
      const body = JSON.stringify({ token, slideIndex: currentRef.current, timeSpentSeconds: timeSpent });
      navigator.sendBeacon("/api/pitch-deck/view", new Blob([body], { type: "application/json" }));
      slideEntryTimeRef.current = Date.now();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        if (!unloadingRef.current) {
          unloadingRef.current = true;
          sendBeaconView();
        }
      } else {
        unloadingRef.current = false;
        slideEntryTimeRef.current = Date.now();
      }
    };

    const handleBeforeUnload = () => {
      if (document.visibilityState === "hidden") {
        return;
      }
      unloadingRef.current = true;
      sendBeaconView();
    };

    const handlePageHide = () => {
      if (!unloadingRef.current) {
        unloadingRef.current = true;
        sendBeaconView();
      }
    };

    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        unloadingRef.current = false;
        slideEntryTimeRef.current = Date.now();
        const token = tokenRef.current;
        if (!token) return;
        (async () => {
          try {
            const r = await fetch(`/api/pitch-deck/verify?token=${encodeURIComponent(token)}`);
            const data = await r.json();
            if (data.valid) {
              setSseEpoch((n) => n + 1);
            } else if (data.expired) {
              setLocation("/?linkExpired=1");
            } else {
              setLocation("/?accessRevoked=1");
            }
          } catch {
            // network error — leave SSE to auto-reconnect via its own onerror
          }
        })();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [authState, setLocation]);

  useEffect(() => {
    if (authState !== "verified") return;
    const token = tokenRef.current;
    if (!token) return;

    const es = new EventSource(`/api/pitch-deck/events?token=${encodeURIComponent(token)}`);

    es.addEventListener("revoked", () => {
      es.close();
      setLocation("/?accessRevoked=1");
    });

    let verifying = false;
    es.onerror = async () => {
      if (verifying) return;
      verifying = true;
      try {
        const r = await fetch(`/api/pitch-deck/verify?token=${encodeURIComponent(token)}`);
        const data = await r.json();
        if (!data.valid) {
          es.close();
          setLocation(data.expired ? "/?linkExpired=1" : "/?accessRevoked=1");
        }
      } catch {
        // network error — leave EventSource to auto-reconnect
      } finally {
        verifying = false;
      }
    };

    return () => es.close();
  }, [authState, sseEpoch, setLocation]);

  useEffect(() => {
    if (authState !== "verified") return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
      else if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [authState, next, prev, close]);

  const [slidesState, setSlidesState] = useState<{ id: number, type: 'entering' | 'active' | 'leaving', dir: number }[]>([{ id: 0, type: 'active', dir: 1 }]);
  const slidesStateRef = useRef(slidesState);
  slidesStateRef.current = slidesState;

  useEffect(() => {
    if (authState !== "verified") return;
    const activeSlide = slidesStateRef.current.find(s => s.type === 'active' || s.type === 'entering');
    if (activeSlide && activeSlide.id !== current) {
      const dir = current > activeSlide.id ? 1 : -1;
      setSlidesState(prev => {
        const leaving = prev.map(s => ({ ...s, type: 'leaving' as const }));
        if (leaving.some(s => s.id === current)) return prev;
        return [...leaving, { id: current, type: 'entering', dir }];
      });
      
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setSlidesState(prev => prev.map(s => s.id === current ? { ...s, type: 'active' } : s));
        });
      });

      const targetId = current;
      setTimeout(() => {
        setSlidesState(prev => prev.filter(s => s.id === targetId || s.type !== 'leaving'));
      }, 350);
    }
  }, [current, authState]);

  if (authState === "loading") {
    return (
      <div className="fixed inset-0 bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-400 text-sm">Verifying access…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col overflow-hidden">
      {/* Slides */}
      {slidesState.map(({ id, type, dir }) => {
        const SlideComp = slideComponents[id];
        const slide = SLIDES[id];
        
        let wrapperClass = "absolute inset-0 transition-all duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)] ";
        if (type === 'entering') {
          wrapperClass += `opacity-0 ${dir === 1 ? 'translate-x-[2%]' : '-translate-x-[2%]'}`;
        } else if (type === 'leaving') {
          wrapperClass += `opacity-0 ${dir === 1 ? '-translate-x-[2%]' : 'translate-x-[2%]'}`;
        } else {
          wrapperClass += "opacity-100 translate-x-0";
        }

        return (
          <div key={id} className={`absolute inset-0 bg-gradient-to-br ${slide.bg} z-0 overflow-hidden`}>
            {slide.image && (
              <div
                className="absolute inset-0 bg-cover bg-center transition-opacity duration-700 pointer-events-none"
                style={{ backgroundImage: `url(${slide.image})`, opacity: type === 'active' ? 0.18 : 0.05 }}
              />
            )}
            <div className={wrapperClass}>
              <div className="relative z-10 w-full h-full overflow-auto flex items-start md:items-center pt-14 pb-20">
                <div className="w-full h-full flex flex-col justify-center">
                  {SlideComp ? <SlideComp /> : <CTASlide onClose={close} />}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Progress bar */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-white/10 z-20">
        <div
          className="h-full bg-emerald-500 transition-all duration-[400ms] ease-out"
          style={{ width: `${((current + 1) / total) * 100}%` }}
        />
      </div>

      {/* Header controls */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20 pointer-events-none">
        <div /> {/* spacer */}
        <button
          onClick={close}
          className="p-3 rounded-full bg-black/20 hover:bg-black/40 backdrop-blur-md transition-colors text-white pointer-events-auto border border-white/10 hover:border-white/30"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Footer Navigation */}
      <div className="absolute bottom-6 left-0 right-0 flex items-center justify-between px-8 z-20 pointer-events-none">
        <div className="flex items-center gap-6 pointer-events-auto">
          <div className="flex items-center gap-3">
            <span className="text-white/60 text-sm font-mono font-bold tracking-widest bg-black/20 px-3 py-1 rounded-full backdrop-blur-md border border-white/5">
              {String(current + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
            <span className="text-white/60 text-sm hidden sm:block font-bold tracking-wide drop-shadow-md">
              {SLIDES[current].label}
            </span>
          </div>
          <span className="text-white/30 text-xs font-mono hidden md:block tracking-widest">
            ← → TO NAVIGATE
          </span>
        </div>

        <div className="flex items-center gap-4 pointer-events-auto bg-black/20 backdrop-blur-md border border-white/5 p-2 rounded-full">
          <Button
            variant="ghost"
            size="icon"
            onClick={prev}
            disabled={current === 0}
            className="w-10 h-10 rounded-full text-white hover:bg-white/20 disabled:opacity-20 transition-all hover:scale-105 active:scale-95"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>

          <div className="flex gap-2 px-2">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`rounded-full transition-all duration-300 ${
                  i === current 
                    ? "w-8 h-2 bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.5)]" 
                    : "w-2 h-2 bg-white/20 hover:bg-white/40"
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={next}
            disabled={current === total - 1}
            className="w-10 h-10 rounded-full text-white hover:bg-white/20 disabled:opacity-20 transition-all hover:scale-105 active:scale-95"
          >
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}