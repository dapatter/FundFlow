import padelActionImage from "@assets/8cf5d77a-9e36-458f-8744-32655c751917_1759559791646.jpg";

export default function InvestmentHighlights() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img 
          src={padelActionImage}
          alt="Padel Tennis in Action"
          className="w-full h-full object-cover"
        />
      </div>
      
      {/* Centered Investment Highlights */}
      <div className="relative z-10 max-w-2xl mx-auto px-6">
        <div className="bg-card/95 backdrop-blur-md border border-card-border rounded-md p-8 shadow-2xl">
          <h2 className="text-3xl font-bold text-foreground mb-8 text-center">Investment Highlights</h2>
          <div className="space-y-6">
            <div className="border-l-4 border-primary pl-4">
              <div className="font-semibold text-foreground mb-1">First-Mover Advantage</div>
              <p className="text-sm text-muted-foreground">
                First beach-based padel club in Da Nang & Hoi An with minimal competition
              </p>
            </div>
            <div className="border-l-4 border-secondary pl-4">
              <div className="font-semibold text-foreground mb-1">Strategic Location</div>
              <p className="text-sm text-muted-foreground">
                International tourism hub with year-round outdoor play potential
              </p>
            </div>
            <div className="border-l-4 border-accent pl-4">
              <div className="font-semibold text-foreground mb-1">Scalable Model</div>
              <p className="text-sm text-muted-foreground">
                Expansion opportunities to Hanoi, Cambodia, Laos, and Myanmar
              </p>
            </div>
            <div className="border-l-4 border-chart-4 pl-4">
              <div className="font-semibold text-foreground mb-1">Multiple Revenue Streams</div>
              <p className="text-sm text-muted-foreground">
                Memberships, court fees, F&B, merchandise, coaching, and tournaments
              </p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-border">
            <div className="text-sm text-muted-foreground mb-2 text-center">Managed by</div>
            <div className="font-semibold text-foreground text-center">Spartan Capital Management Pty Ltd</div>
            <div className="text-sm text-muted-foreground text-center">AFSL: 514394 | ACN: 626 331 217</div>
          </div>
        </div>
      </div>
    </section>
  );
}
