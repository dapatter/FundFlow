import { Users, Clock, ShoppingBag, Trophy, Utensils, Dumbbell } from "lucide-react";

const membershipTiers = [
  {
    tier: "Expat Member",
    price: "$80",
    period: "/month",
    color: "#4A7FCB",
    perks: ["Unlimited court access", "All club locations", "Guest passes (2/mo)", "Coaching discounts"],
  },
  {
    tier: "Local Member",
    price: "$50",
    period: "/month",
    color: "#3DAA6A",
    featured: true,
    perks: ["Unlimited court access", "All club locations", "Priority bookings", "League participation"],
  },
  {
    tier: "Junior / Student",
    price: "$10",
    period: "/month",
    color: "#C9A84C",
    perks: ["Academy access", "School program", "Supervised sessions", "Holiday clinics"],
  },
];

const revenueStreams = [
  { icon: <Users className="w-5 h-5" />,       label: "Memberships",        desc: "Tiered recurring monthly revenue — expat, local & junior", color: "#4A7FCB" },
  { icon: <Clock className="w-5 h-5" />,        label: "Court Hire",         desc: "$12–19/hr · peak and off-peak pricing · 16 hours/day",    color: "#3DAA6A" },
  { icon: <Dumbbell className="w-5 h-5" />,     label: "Coaching Academy",   desc: "Group and private lessons, junior academy programs",       color: "#E05A2B" },
  { icon: <Trophy className="w-5 h-5" />,       label: "Tournaments",        desc: "Entry fees, sponsorship, broadcast rights, prize money",   color: "#C9A84C" },
  { icon: <ShoppingBag className="w-5 h-5" />,  label: "Equipment Sales",    desc: "Exclusive Laykold distribution — courts, racquets, balls", color: "#9B59B6" },
  { icon: <Utensils className="w-5 h-5" />,     label: "F&B & Clubhouse",    desc: "Beach bar, food trucks, Blackfin restaurant partnership",  color: "#E67E22" },
];

const comparison = [
  { label: "VietPadel HCMC — court fee",   value: "$19–23/hr",  note: "4× tennis court price · urban congestion" },
  { label: "Da Nang target — court fee",    value: "$12–16/hr",  note: "Competitive pricing · beach location advantage" },
  { label: "HCMC supply",                   value: "12 courts",  note: "3 clubs · urban-only · no beach offering" },
  { label: "Da Nang + Hoi An supply",       value: "0 courts",   note: "First-mover · zero direct competition" },
];

export default function BusinessModel() {
  return (
    <section className="py-24 bg-black text-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">

        {/* Header */}
        <div className="text-center mb-16">
          <p className="text-xs font-semibold tracking-[0.35em] text-white/40 uppercase mb-4">Revenue Architecture</p>
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">Business Model</h2>
          <p className="text-white/50 text-lg max-w-2xl mx-auto">
            Six diversified revenue streams anchored by recurring membership income — 
            building a resilient, high-margin sports club business.
          </p>
        </div>

        {/* Revenue Streams */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-16">
          {revenueStreams.map(({ icon, label, desc, color }) => (
            <div
              key={label}
              className="flex gap-4 p-5 rounded-md hover-elevate"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
              data-testid={`card-revenue-${label.toLowerCase().replace(/[\s/&]+/g, '-')}`}
            >
              <div className="p-2.5 rounded-md shrink-0 mt-0.5" style={{ background: `${color}20`, color }}>
                {icon}
              </div>
              <div>
                <p className="font-semibold text-white mb-1">{label}</p>
                <p className="text-sm text-white/45 leading-snug">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Membership Tiers */}
        <div className="mb-16">
          <h3 className="text-center text-sm font-semibold tracking-widest uppercase text-white/40 mb-8">Membership Pricing</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {membershipTiers.map(({ tier, price, period, color, perks, featured }) => (
              <div
                key={tier}
                className="relative rounded-md p-7 flex flex-col"
                style={{
                  background: featured ? `${color}14` : "rgba(255,255,255,0.03)",
                  border: `1px solid ${featured ? color + "50" : "rgba(255,255,255,0.08)"}`,
                }}
              >
                {featured && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest" style={{ background: color, color: "#fff" }}>
                    Most Popular
                  </div>
                )}
                <p className="text-sm font-semibold tracking-wide" style={{ color }}>{tier}</p>
                <div className="mt-3 mb-5 flex items-end gap-1">
                  <span className="text-4xl font-bold text-white font-mono">{price}</span>
                  <span className="text-white/35 text-sm mb-1">{period}</span>
                </div>
                <ul className="space-y-2.5 flex-1">
                  {perks.map((p) => (
                    <li key={p} className="flex items-center gap-2.5 text-sm text-white/60">
                      <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="text-center text-white/20 text-xs mt-4">400 member target at Da Nang · Year 1 forecast: $283k membership revenue</p>
        </div>

        {/* Competitive Comparison */}
        <div className="rounded-md p-8" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}>
          <h3 className="text-sm font-semibold tracking-widest uppercase text-white/40 mb-6">Market Comparison — Da Nang vs. HCMC</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {comparison.map(({ label, value, note }) => (
              <div key={label} className="flex items-start gap-4 p-4 rounded-sm" style={{ background: "rgba(255,255,255,0.03)" }}>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-white/40 mb-1">{label}</p>
                  <p className="text-xl font-bold font-mono text-white">{value}</p>
                  <p className="text-xs text-white/35 mt-1">{note}</p>
                </div>
              </div>
            ))}
          </div>
          <div
            className="mt-6 p-5 rounded-sm text-sm leading-relaxed"
            style={{ background: "rgba(61,170,106,0.08)", border: "1px solid rgba(61,170,106,0.2)" }}
          >
            <span className="font-semibold text-green-400">Opportunity: </span>
            <span className="text-white/60">
              VietPadel charges 4× the price of tennis in a congested city with limited supply. 
              Da Nang &amp; Hoi An have zero direct competition, lower operating costs, a beach setting, 
              and a ready-made expat and tourist audience — creating a structurally superior business at better pricing.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
