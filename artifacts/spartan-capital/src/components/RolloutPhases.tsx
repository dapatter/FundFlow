import { MapPin, CheckCircle2, Circle, ArrowRight } from "lucide-react";

const phases = [
  {
    phase: "Phase 1",
    location: "Da Nang",
    status: "active",
    courts: 6,
    highlight: "POC",
    details: [
      "2.5 ha beachside site · $3.3k/mo lease",
      "6 Laykold padel courts under cover",
      "Blackfin food trucks + F&B",
      "Target 200+ members at launch",
      "Break-even in Year 1",
    ],
    color: "#3DAA6A",
  },
  {
    phase: "Phase 2",
    location: "Hoi An",
    status: "active",
    courts: 4,
    highlight: "Beach Club",
    details: [
      "Adjacent to Blackfin Restaurant & Clubhouse",
      "40 min commute from Da Nang",
      "Coastal resort clientele + expats",
      "Shared membership with Phase 1",
      "Combined ~400 members target",
    ],
    color: "#4A7FCB",
  },
  {
    phase: "Phase 3",
    location: "Hanoi",
    status: "upcoming",
    courts: 12,
    highlight: "Full Club",
    details: [
      "6 + 6 courts across 2 clubs",
      "Full clubhouse: spa, sauna, restaurant & bar",
      "Slice Vietnam partnership",
      "Premium treatment facilities",
      "Year 2–3 expansion target",
    ],
    color: "#E05A2B",
  },
  {
    phase: "Phase 4",
    location: "Nha Trang",
    status: "upcoming",
    courts: 6,
    highlight: "Coastal",
    details: [
      "Resort and tourism focused",
      "High international visitor volume",
      "Beach padel + wellness model",
      "SEA tour circuit integration",
      "Year 3 target",
    ],
    color: "#C9A84C",
  },
  {
    phase: "Phase 5",
    location: "Ho Chi Minh City",
    status: "upcoming",
    courts: 12,
    highlight: "M&A / Build",
    details: [
      "2 clubs — M&A or greenfield build",
      "Largest addressable market in Vietnam",
      "Corporate memberships focus",
      "National league headquarters",
      "SEA tour event hosting",
    ],
    color: "#9B59B6",
  },
];

export default function RolloutPhases() {
  return (
    <section className="py-24 bg-background overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">

        {/* Header */}
        <div className="text-center mb-16">
          <p className="text-xs font-semibold tracking-[0.35em] text-muted-foreground uppercase mb-4">5-Phase Expansion Strategy</p>
          <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-4">National Rollout Plan</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            A proven proof-of-concept model in Da Nang &amp; Hoi An, scaling to a national network 
            and South East Asian padel tour circuit.
          </p>
        </div>

        {/* Phase Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-12">
          {phases.map(({ phase, location, status, courts, highlight, details, color }) => (
            <div
              key={phase}
              className="bg-card border border-card-border rounded-md p-5 flex flex-col hover-elevate relative overflow-hidden"
              data-testid={`card-phase-${location.toLowerCase().replace(/\s+/g, '-')}`}
            >
              {/* Coloured top bar */}
              <div className="absolute top-0 left-0 right-0 h-0.5" style={{ backgroundColor: color }} />

              <div className="flex items-start justify-between mb-4">
                <div>
                  <span className="text-[10px] font-semibold tracking-widest uppercase" style={{ color }}>
                    {phase}
                  </span>
                  <h3 className="text-lg font-bold text-foreground mt-0.5">{location}</h3>
                </div>
                {status === "active"
                  ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-1" style={{ color }} />
                  : <Circle className="w-4 h-4 shrink-0 mt-1 text-muted-foreground/40" />
                }
              </div>

              <div className="flex items-center gap-3 mb-4">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-semibold" style={{ background: `${color}18`, color }}>
                  <MapPin className="w-3 h-3" />
                  {courts} Courts
                </div>
                <span className="text-xs text-muted-foreground font-medium">{highlight}</span>
              </div>

              <ul className="space-y-1.5 flex-1">
                {details.map((d) => (
                  <li key={d} className="flex items-start gap-2 text-xs text-muted-foreground leading-snug">
                    <ArrowRight className="w-3 h-3 shrink-0 mt-0.5" style={{ color }} />
                    {d}
                  </li>
                ))}
              </ul>

              <div className="mt-4 pt-4 border-t border-card-border">
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-sm" style={{
                  background: status === "active" ? `${color}20` : "rgba(128,128,128,0.1)",
                  color: status === "active" ? color : "rgba(128,128,128,0.6)"
                }}>
                  {status === "active" ? "In Progress" : "Upcoming"}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* SEA Tour Banner */}
        <div
          className="rounded-md p-8 text-center"
          style={{ background: "linear-gradient(135deg, rgba(74,127,203,0.12) 0%, rgba(61,170,106,0.12) 100%)", border: "1px solid rgba(74,127,203,0.2)" }}
        >
          <p className="text-xs tracking-widest uppercase text-white/40 mb-3">End Game</p>
          <h3 className="text-2xl font-bold text-foreground mb-3">South East Asia Padel Tour Circuit</h3>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm leading-relaxed">
            Vietnam → Cambodia → Laos → Myanmar · Exclusive distribution rights across the region for Laykold courts and equipment. 
            A national league, international tournaments, media rights, and sponsorship — modelled on the trajectory of F1 and UFC in Asia.
          </p>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 mt-6">
            {[
              { val: "127M", label: "Regional TAM" },
              { val: "5", label: "Countries" },
              { val: "40+", label: "Courts Planned" },
              { val: "SEA", label: "Tour Circuit" },
            ].map(({ val, label }) => (
              <div key={label} className="text-center">
                <p className="text-2xl font-bold font-mono text-foreground">{val}</p>
                <p className="text-xs uppercase tracking-widest text-muted-foreground mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
