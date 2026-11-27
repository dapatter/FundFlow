import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { TrendingUp, DollarSign, Target } from "lucide-react";

const danangData = [
  { year: "Year 1", revenue: 435, profit: 163 },
  { year: "Year 2", revenue: 564, profit: 448 },
  { year: "Year 3", revenue: 613, profit: 487 },
];

const hanoiData = [
  { year: "Year 1", revenue: 811,  profit: 542  },
  { year: "Year 2", revenue: 1264, profit: 1148 },
  { year: "Year 3", revenue: 1411, profit: 1285 },
];

const revenueBreakdown = [
  { stream: "Memberships",   danang: 283, hanoi: 653  },
  { stream: "Court Hire",    danang: 125, hanoi: 148  },
  { stream: "Racquet/Ball",  danang: 27,  hanoi: 10   },
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-black/90 border border-white/10 rounded-md px-4 py-3 text-sm">
      <p className="text-white/60 mb-2 font-medium">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="font-mono">
          {p.name}: ${p.value.toLocaleString()}k
        </p>
      ))}
    </div>
  );
};

export default function FinancialProjections() {
  return (
    <section className="py-24 bg-black text-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">

        {/* Header */}
        <div className="text-center mb-16">
          <p className="text-xs font-semibold tracking-[0.35em] text-white/40 uppercase mb-4">Investor Deck · Financial Summary</p>
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">3-Year Financial Projections</h2>
          <p className="text-white/55 text-lg max-w-2xl mx-auto">
            Conservative modelling based on 25% of HCMC membership penetration for Da Nang &amp; Hoi An, 
            scaling to Hanoi and Ho Chi Minh City.
          </p>
        </div>

        {/* Setup Cost Callout */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-16">
          {[
            { icon: <DollarSign className="w-5 h-5" />, val: "$163,222", label: "Da Nang Setup Cost", sub: "Courts + legal + equipment" },
            { icon: <Target className="w-5 h-5" />,     val: "$3,300/mo", label: "Land Lease",          sub: "2.5 ha, 5–10 year term"    },
            { icon: <TrendingUp className="w-5 h-5" />, val: "20.41%",    label: "Minimum IRR",          sub: "Conservative scenario"      },
          ].map(({ icon, val, label, sub }) => (
            <div key={label}
              className="flex items-center gap-4 px-6 py-5 rounded-md"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
            >
              <div className="p-2.5 rounded-md bg-white/8 text-white/70 shrink-0">{icon}</div>
              <div>
                <p className="text-2xl font-bold font-mono text-white">{val}</p>
                <p className="text-sm font-medium text-white/70">{label}</p>
                <p className="text-xs text-white/35">{sub}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid lg:grid-cols-2 gap-8 mb-12">

          {/* Da Nang & Hoi An Chart */}
          <div className="rounded-md p-6" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <div className="mb-6">
              <p className="text-xs tracking-widest uppercase text-white/35 mb-1">Phase 1 &amp; 2</p>
              <h3 className="text-xl font-bold text-white">Da Nang + Hoi An</h3>
              <p className="text-sm text-white/45 mt-1">4 courts each · Beach club model</p>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={danangData} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="year" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `$${v}k`} tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ color: "rgba(255,255,255,0.5)", fontSize: 12, paddingTop: 12 }} />
                <Bar dataKey="revenue" name="Revenue" fill="#4A7FCB" radius={[3,3,0,0]} />
                <Bar dataKey="profit"  name="Profit"  fill="#3DAA6A" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-3 gap-3 mt-6">
              {danangData.map(({ year, revenue, profit }) => (
                <div key={year} className="text-center p-3 rounded-sm" style={{ background: "rgba(255,255,255,0.03)" }}>
                  <p className="text-[10px] text-white/35 uppercase tracking-wider mb-1">{year}</p>
                  <p className="text-base font-bold font-mono text-white">${revenue}k</p>
                  <p className="text-xs text-green-400 font-mono">${profit}k net</p>
                </div>
              ))}
            </div>
          </div>

          {/* Hanoi & HCMC Chart */}
          <div className="rounded-md p-6" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <div className="mb-6">
              <p className="text-xs tracking-widest uppercase text-white/35 mb-1">Phase 3, 4 &amp; 5</p>
              <h3 className="text-xl font-bold text-white">Hanoi + HCMC Expansion</h3>
              <p className="text-sm text-white/45 mt-1">6 courts each · Full clubhouse</p>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={hanoiData} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="year" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `$${v}k`} tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ color: "rgba(255,255,255,0.5)", fontSize: 12, paddingTop: 12 }} />
                <Bar dataKey="revenue" name="Revenue" fill="#E05A2B" radius={[3,3,0,0]} />
                <Bar dataKey="profit"  name="Profit"  fill="#C9A84C" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-3 gap-3 mt-6">
              {hanoiData.map(({ year, revenue, profit }) => (
                <div key={year} className="text-center p-3 rounded-sm" style={{ background: "rgba(255,255,255,0.03)" }}>
                  <p className="text-[10px] text-white/35 uppercase tracking-wider mb-1">{year}</p>
                  <p className="text-base font-bold font-mono text-white">${(revenue/1000).toFixed(1)}M</p>
                  <p className="text-xs text-amber-400 font-mono">${(profit/1000).toFixed(1)}M net</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Revenue Breakdown */}
        <div className="rounded-md p-6" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}>
          <h3 className="text-base font-semibold text-white/70 mb-6 uppercase tracking-widest text-center text-sm">Year 1 Revenue Breakdown — USD (000s)</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={revenueBreakdown} layout="vertical" barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => `$${v}k`} tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="stream" tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 12 }} axisLine={false} tickLine={false} width={90} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ color: "rgba(255,255,255,0.5)", fontSize: 12 }} />
              <Bar dataKey="danang" name="Da Nang/Hoi An" fill="#4A7FCB" radius={[0,3,3,0]} />
              <Bar dataKey="hanoi"  name="Hanoi/HCMC"     fill="#E05A2B" radius={[0,3,3,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Disclaimer */}
        <p className="text-center text-white/20 text-xs mt-8 max-w-2xl mx-auto">
          Projections based on conservative court utilisation rates. Excludes roof costs, F&amp;B, and equipment sales revenue. 
          Corporate tax rate of 20% applicable. Past performance is not indicative of future results.
        </p>
      </div>
    </section>
  );
}
