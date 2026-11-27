import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import businessBg from '@assets/stock_images/money_consolidation__76f6f932.jpg';

export default function PadelLeagues() {
  const leagueData = [
    {
      name: "Premier Padel",
      value: 25,
      color: "hsl(var(--primary))",
      region: "Global (5 Continents)",
      tournaments: 25,
      prizePool: "€12M+",
      players: "600+",
      description: "Leading global circuit - 4 Majors, P1 & P2 tournaments"
    },
    {
      name: "Cupra FIP Tour",
      value: 355,
      color: "hsl(14 90% 60%)",
      region: "Global (36 Nations)",
      tournaments: 355,
      prizePool: "€8M+",
      players: "3,500+",
      description: "Developmental circuit with international tournaments"
    },
    {
      name: "Asia Pacific Padel Tour",
      value: 12,
      color: "hsl(280 65% 60%)",
      region: "Asia Pacific",
      tournaments: 12,
      prizePool: "$100K+ USD",
      players: "300+",
      description: "Regional tour - Grand Slams, Masters & Open events"
    },
    {
      name: "A1 Padel",
      value: 18,
      color: "hsl(142 76% 36%)",
      region: "Europe & Monaco",
      tournaments: 18,
      prizePool: "€2M+",
      players: "200+",
      description: "Premium circuit with exclusive venues"
    },
    {
      name: "Pro Padel League",
      value: 10,
      color: "hsl(217 91% 60%)",
      region: "North America",
      tournaments: 10,
      prizePool: "$1M USD",
      players: "120+",
      description: "City-based franchise format (10 teams)"
    }
  ];

  const chartData = leagueData.map(league => ({
    name: league.name,
    value: league.tournaments,
    fill: league.color
  }));

  return (
    <section className="min-h-screen flex items-center justify-center bg-background relative py-8">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: `url(${businessBg})`,
          backgroundPosition: 'center'
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/50 to-black/40" />
      
      <div className="relative z-10 w-full max-w-5xl mx-auto px-4">
        {/* Consolidation Opportunity Section - MOVED TO TOP */}
        <div className="mb-8 bg-card/95 backdrop-blur-sm rounded-lg p-4 border border-border">
          <h3 className="text-xl font-bold text-card-foreground mb-3 text-center" data-testid="text-consolidation-title">
            The Consolidation Opportunity
          </h3>
          <p className="text-sm text-muted-foreground mb-4 text-center max-w-3xl mx-auto">
            Like Formula 1, UFC, WSL, and LIV Golf, padel presents a unique opportunity to consolidate fragmented 
            circuits under a single unified banner—creating exponential value through economies of scale and unified branding
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            {/* Successful Models */}
            <div>
              <h4 className="text-base font-bold text-card-foreground mb-2 flex items-center gap-2">
                <span className="text-lg">✓</span> Proven Consolidation Models
              </h4>
              <div className="space-y-2">
                <div className="bg-background/50 rounded-lg p-2">
                  <p className="text-sm font-semibold text-card-foreground mb-0.5">Formula 1 (Liberty Media)</p>
                  <p className="text-xs text-muted-foreground mb-1">Single championship, 60% revenue share to teams</p>
                  <p className="text-sm font-bold text-primary">$3.6B Annual Revenue</p>
                </div>
                <div className="bg-background/50 rounded-lg p-2">
                  <p className="text-sm font-semibold text-card-foreground mb-0.5">UFC (TKO Group)</p>
                  <p className="text-xs text-muted-foreground mb-1">Vertical integration, eliminated competing leagues</p>
                  <p className="text-sm font-bold text-primary">11th Global Sports Property</p>
                </div>
                <div className="bg-background/50 rounded-lg p-2">
                  <p className="text-sm font-semibold text-card-foreground mb-0.5">World Surf League</p>
                  <p className="text-xs text-muted-foreground mb-1">Unified global tour, pioneered equal prize money</p>
                  <p className="text-sm font-bold text-primary">28M+ Hours Consumed</p>
                </div>
              </div>
            </div>

            {/* Value Creation */}
            <div>
              <h4 className="text-base font-bold text-card-foreground mb-2 flex items-center gap-2">
                <span className="text-lg">💎</span> Value Creation Levers
              </h4>
              <div className="space-y-1.5">
                <div className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-card-foreground">Centralized Media Rights</p>
                    <p className="text-xs text-muted-foreground">10-20x premium vs. fragmented circuits</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-card-foreground">Global Sponsorship Packages</p>
                    <p className="text-xs text-muted-foreground">Fortune 500 partnerships at scale</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-card-foreground">Fan Clarity & Growth</p>
                    <p className="text-xs text-muted-foreground">Single championship accelerates adoption</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-card-foreground">Cost Efficiency</p>
                    <p className="text-xs text-muted-foreground">Eliminate duplicate infrastructure</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-card-foreground">Premium Positioning</p>
                    <p className="text-xs text-muted-foreground">F1-style destination events</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* The Opportunity */}
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-3">
            <h4 className="text-base font-bold text-card-foreground mb-2 text-center">The Strategic Window</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-lg font-bold text-primary mb-1">€24M+</p>
                <p className="text-xs text-muted-foreground">Current fragmented prize pools</p>
              </div>
              <div>
                <p className="text-lg font-bold text-primary mb-1">€200M+</p>
                <p className="text-xs text-muted-foreground">Estimated unified revenue potential</p>
              </div>
              <div>
                <p className="text-lg font-bold text-primary mb-1">8-10x</p>
                <p className="text-xs text-muted-foreground">Revenue multiplier</p>
              </div>
            </div>
            <p className="text-center text-muted-foreground mt-3 text-xs">
              As F1 demonstrated ($4.4B acquisition → $3.6B annual revenue), consolidation transforms 
              fragmented sports into premium global properties.
            </p>
          </div>
        </div>

        {/* Global Professional Circuits Section */}
        <div className="bg-card/95 backdrop-blur-sm rounded-lg p-4 border border-border">
          <h3 className="text-xl font-bold text-card-foreground mb-3 text-center" data-testid="text-leagues-title">
            Global Padel Professional Circuits
          </h3>
          <p className="text-sm text-muted-foreground mb-4 text-center max-w-3xl mx-auto" data-testid="text-leagues-subtitle">
            Five major circuits with 420+ tournaments annually across 5 continents
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start mb-4">
            {/* Left Column: Pie Chart + A1 Padel and Pro Padel League */}
            <div className="space-y-2">
              {/* Pie Chart */}
              <div className="bg-background/50 rounded-lg p-4 border border-border">
                <h3 className="text-base font-semibold text-card-foreground mb-3 text-center" data-testid="text-distribution-title">
                  Tournament Distribution
                </h3>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      labelLine={true}
                      label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                      outerRadius={60}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Legend 
                      verticalAlign="bottom" 
                      height={36}
                      iconType="circle"
                      wrapperStyle={{ fontSize: '11px' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <p className="text-xs text-muted-foreground text-center mt-2" data-testid="text-total-tournaments">
                  Total Tournaments: <span className="font-bold text-card-foreground">420</span>
                </p>
              </div>

              {/* A1 Padel and Pro Padel League (indices 3 and 4) */}
              {leagueData.slice(3, 5).map((league, idx) => {
                const index = idx + 3;
                return (
                  <div
                    key={index}
                    className="bg-background/50 rounded-lg p-3 border border-border hover-elevate"
                    data-testid={`card-league-${index}`}
                  >
                    <div className="flex items-start gap-2">
                      <div 
                        className="w-3 h-3 rounded-full mt-0.5 flex-shrink-0"
                        style={{ backgroundColor: league.color }}
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold text-card-foreground mb-1" data-testid={`text-league-name-${index}`}>
                          {league.name}
                        </h4>
                        <p className="text-xs text-muted-foreground mb-2" data-testid={`text-league-description-${index}`}>
                          {league.description}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <p className="text-xs text-muted-foreground">Region</p>
                            <p className="text-xs font-semibold text-card-foreground" data-testid={`text-league-region-${index}`}>
                              {league.region}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Tournaments</p>
                            <p className="text-xs font-semibold text-card-foreground" data-testid={`text-league-tournaments-${index}`}>
                              {league.tournaments}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Prize Pool</p>
                            <p className="text-xs font-semibold text-card-foreground" data-testid={`text-league-prize-${index}`}>
                              {league.prizePool}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Players</p>
                            <p className="text-xs font-semibold text-card-foreground" data-testid={`text-league-players-${index}`}>
                              {league.players}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Column: First 3 League Cards */}
            <div className="grid grid-cols-1 gap-2">
              {leagueData.slice(0, 3).map((league, index) => (
                <div
                  key={index}
                  className="bg-background/50 rounded-lg p-3 border border-border hover-elevate"
                  data-testid={`card-league-${index}`}
                >
                  <div className="flex items-start gap-2">
                    <div 
                      className="w-3 h-3 rounded-full mt-0.5 flex-shrink-0"
                      style={{ backgroundColor: league.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-card-foreground mb-1" data-testid={`text-league-name-${index}`}>
                        {league.name}
                      </h4>
                      <p className="text-xs text-muted-foreground mb-2" data-testid={`text-league-description-${index}`}>
                        {league.description}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <p className="text-xs text-muted-foreground">Region</p>
                          <p className="text-xs font-semibold text-card-foreground" data-testid={`text-league-region-${index}`}>
                            {league.region}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Tournaments</p>
                          <p className="text-xs font-semibold text-card-foreground" data-testid={`text-league-tournaments-${index}`}>
                            {league.tournaments}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Prize Pool</p>
                          <p className="text-xs font-semibold text-card-foreground" data-testid={`text-league-prize-${index}`}>
                            {league.prizePool}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Players</p>
                          <p className="text-xs font-semibold text-card-foreground" data-testid={`text-league-players-${index}`}>
                            {league.players}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Key Highlights */}
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-3">
            <h4 className="text-base font-bold text-card-foreground mb-2 text-center">Key Highlights</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-lg font-bold text-primary mb-1" data-testid="text-global-reach">€24M+</p>
                <p className="text-xs text-muted-foreground">Combined Annual Prize Money</p>
              </div>
              <div>
                <p className="text-lg font-bold text-primary mb-1" data-testid="text-professional-players">4,700+</p>
                <p className="text-xs text-muted-foreground">Professional Players Worldwide</p>
              </div>
              <div>
                <p className="text-lg font-bold text-primary mb-1" data-testid="text-broadcasting-reach">150M+</p>
                <p className="text-xs text-muted-foreground">Households Reached (Premier Padel)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
