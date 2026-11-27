import { Building2, Target, Trophy, Sparkles, TrendingUp, DollarSign } from "lucide-react";
import backgroundImage from "@assets/IMG_1370_1759562443162.jpeg";

interface InfoCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

function InfoCard({ icon, title, description }: InfoCardProps) {
  return (
    <div className="flex gap-4">
      <div className="flex-shrink-0">
        <div className="w-12 h-12 bg-primary/10 rounded-md flex items-center justify-center text-primary">
          {icon}
        </div>
      </div>
      <div>
        <h3 className="text-xl font-semibold text-foreground mb-2">{title}</h3>
        <p className="text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

interface MarketStatProps {
  icon: React.ReactNode;
  value: string;
  label: string;
  subtext?: string;
}

function MarketStatCard({ icon, value, label, subtext }: MarketStatProps) {
  return (
    <div className="bg-card/95 backdrop-blur-sm border border-card-border rounded-md p-3 hover-elevate">
      <div className="flex items-start justify-between mb-2">
        <div className="p-1.5 bg-primary/10 rounded-md text-primary">
          {icon}
        </div>
      </div>
      <div className="font-mono text-xl font-bold text-foreground mb-0.5">
        {value}
      </div>
      <div className="text-xs font-medium text-foreground mb-0.5">{label}</div>
      {subtext && <div className="text-xs text-muted-foreground">{subtext}</div>}
    </div>
  );
}

export default function CompanyInfo() {
  return (
    <section className="relative min-h-screen flex items-center py-20 overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img 
          src={backgroundImage}
          alt="VTNAM Background"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-background/80" />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-6">
            VTNAM Sports Management LLC Vision
          </h2>
          <p className="text-lg font-bold text-muted-foreground max-w-3xl mx-auto mb-4">
            A pioneering sports management company bringing world-class padel tennis facilities 
            to Vietnam, with a vision to become the No. 1 sports destination globally.
          </p>
          <p className="text-2xl font-bold text-foreground max-w-3xl mx-auto">
            Make a Vietnamese player an International World No. 1 in Padel Tennis. 🇻🇳
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          <InfoCard
            icon={<Building2 className="w-6 h-6" />}
            title="Sports Management"
            description="Comprehensive facility management, coaching programs, and league operations"
          />
          <InfoCard
            icon={<Target className="w-6 h-6" />}
            title="Youth Education"
            description="Development programs fostering healthy lifestyles and athletic excellence"
          />
          <InfoCard
            icon={<Trophy className="w-6 h-6" />}
            title="Tourism & Events"
            description="International tournaments and padel wellness tours across Southeast Asia"
          />
          <InfoCard
            icon={<Sparkles className="w-6 h-6" />}
            title="Digital Media & IP"
            description="ASEAN and global padel leagues with media rights and intellectual property"
          />
        </div>

        {/* Market Comparables */}
        <div className="bg-card/90 backdrop-blur-md border border-card-border rounded-md p-3 mb-8 max-w-2xl mx-auto">
          <h3 className="text-lg font-bold text-foreground mb-0.5 text-center">Market Value Comparables</h3>
          <p className="text-xs text-muted-foreground text-center mb-3">Industry benchmarks</p>
          
          <div className="mb-3">
            <h4 className="text-sm font-semibold text-foreground mb-2">Sports Management</h4>
            <div className="grid md:grid-cols-2 gap-3">
              <MarketStatCard
                icon={<Building2 className="w-4 h-4" />}
                value="$9B"
                label="Global Market Size"
                subtext="Sports management software (2024)"
              />
              <MarketStatCard
                icon={<TrendingUp className="w-4 h-4" />}
                value="$3.25B"
                label="IMG Valuation"
                subtext="Leading sports management company"
              />
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-2">Digital Media & IP</h4>
            <div className="grid md:grid-cols-2 gap-3">
              <MarketStatCard
                icon={<TrendingUp className="w-4 h-4" />}
                value="$1.1B/yr"
                label="UFC Media Rights"
                subtext="Paramount+ deal (2026-2032)"
              />
              <MarketStatCard
                icon={<DollarSign className="w-4 h-4" />}
                value="~$92M/yr"
                label="World Surf League"
                subtext="ESPN+ streaming & TV rights"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
