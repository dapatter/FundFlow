import padelFacilityImage from "@assets/z6398376407021_bf5c0c0da7d33e4e9019494f8136e05f_1759556801330.jpg";
import { TrendingUp, DollarSign, Users, ArrowUpRight, Crown, Sparkles, Wallet } from "lucide-react";

interface EconomicStatCardProps {
  icon: React.ReactNode;
  value: string;
  label: string;
  subtext?: string;
}

function EconomicStatCard({ icon, value, label, subtext }: EconomicStatCardProps) {
  return (
    <div className="bg-card border border-card-border rounded-md p-6 hover-elevate" data-testid={`card-economic-${label.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 bg-primary/10 rounded-md text-primary">
          {icon}
        </div>
      </div>
      <div className="font-mono text-2xl lg:text-3xl font-bold text-foreground mb-1" data-testid={`text-economic-value-${label.toLowerCase().replace(/\s+/g, '-')}`}>
        {value}
      </div>
      <div className="text-sm font-medium text-foreground mb-1">{label}</div>
      {subtext && <div className="text-xs text-muted-foreground">{subtext}</div>}
    </div>
  );
}

export default function MarketStats() {
  return (
    <section className="py-20 bg-background">
      {/* Padel Facility Rendering Section */}
      <div 
        className="relative min-h-[600px] bg-contain bg-no-repeat mb-12"
        style={{ 
          backgroundImage: `url(${padelFacilityImage})`,
          backgroundPosition: 'center 64px'
        }}
      >
        <div className="relative z-10 max-w-6xl mx-auto px-6 pt-8">
          <div className="text-center mb-16 bg-background/70 backdrop-blur-sm rounded-md py-8 px-6 max-w-4xl mx-auto">
            <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-4 flex items-center justify-center gap-3">
              The Vietnam Padel Tennis Opportunity
              <span className="text-4xl">🇻🇳</span>
            </h2>
            <p className="text-base lg:text-lg text-foreground max-w-3xl mx-auto mb-4">
              We have secured the exclusive distribution rights for premium Laykold padel courts and turf for Vietnam, Laos and Cambodia, which are world leading courts and surfaces used at the US and Australian tennis opens. This further increases our TAM from 100m to 127m across the region.
            </p>
            <p className="text-lg text-foreground/90 max-w-3xl mx-auto">
              Padel is the fastest-growing sport globally, with explosive growth across 110 countries. 
              Vietnam represents an untapped market with perfect conditions for success.
            </p>
          </div>
        </div>
      </div>

      {/* Why Vietnam Section */}
      <div className="max-w-6xl mx-auto px-6 mb-12">
        <div className="bg-card border border-card-border rounded-md p-8 shadow-lg mb-12">
          <h3 className="text-2xl font-semibold text-foreground mb-6">Why Vietnam? Why Now?</h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <h4 className="font-semibold text-foreground mb-3">Market Advantages</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-accent rounded-full mt-2" />
                  <span>Only 3 clubs in Ho Chi Minh City - minimal competition</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-accent rounded-full mt-2" />
                  <span>High racket sports participation (badminton, tennis, pickleball)</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-accent rounded-full mt-2" />
                  <span>Large expat community and international tourism</span>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-3">Da Nang & Hoi An</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-secondary rounded-full mt-2" />
                  <span>Beach club culture with year-round outdoor play</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-secondary rounded-full mt-2" />
                  <span>International 5-star hotel and resort destination</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-secondary rounded-full mt-2" />
                  <span>Lower operational costs than HCMC, better accessibility</span>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-3">Economic Factors</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2" />
                  <span>New International finance centre in Da Nang</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2" />
                  <span>Free trade port</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2" />
                  <span>Multiple software parks</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2" />
                  <span>Binance opening crypto centre of expertise</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Vietnam Economic Data */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-6">
          <EconomicStatCard
            icon={<TrendingUp className="w-5 h-5" />}
            value="7.09%"
            label="GDP Growth Rate"
            subtext="2024 annual growth"
          />
          <EconomicStatCard
            icon={<DollarSign className="w-5 h-5" />}
            value="$476B"
            label="GDP Size"
            subtext="2024 total economy"
          />
          <EconomicStatCard
            icon={<Users className="w-5 h-5" />}
            value="0.63%"
            label="Population Growth"
            subtext="101M total population"
          />
          <EconomicStatCard
            icon={<ArrowUpRight className="w-5 h-5" />}
            value="13M"
            label="Middle Class"
            subtext="Expected to double by 2026"
          />
          <EconomicStatCard
            icon={<Sparkles className="w-5 h-5" />}
            value="19,400"
            label="Millionaires"
            subtext="High-net-worth individuals"
          />
          <EconomicStatCard
            icon={<Wallet className="w-5 h-5" />}
            value="$600B"
            label="Personal Wealth"
            subtext="Projected by 2027"
          />
          <EconomicStatCard
            icon={<Crown className="w-5 h-5" />}
            value="127M"
            label="Regional TAM"
            subtext="Vietnam, Laos, Cambodia"
          />
        </div>
      </div>
    </section>
  );
}
