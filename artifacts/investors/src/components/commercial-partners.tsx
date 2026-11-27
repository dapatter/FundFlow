import { ArrowRight } from 'lucide-react';

export function CommercialPartners() {
  return (
    <div className="text-left space-y-10" data-testid="commercial-partners">
      <div className="grid md:grid-cols-2 gap-8 border-y border-primary/15 py-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-primary mb-3">Commercial growth · Shayne Arundell</p>
          <h4 className="font-serif text-2xl mb-3">Enter the market. Build the business.</h4>
          <p className="text-sm text-muted-foreground leading-relaxed">As Global Commercial Partner, Shayne leads positioning, enterprise sales and regional market entry execution. Where expansion requires funding, he originates capital raising mandates for Spartan’s licensed team.</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-primary mb-3">Capital · Darren Patterson</p>
          <h4 className="font-serif text-2xl mb-3">Connect expansion with capital.</h4>
          <p className="text-sm text-muted-foreground leading-relaxed">Managing Director Darren Patterson leads the capital side. The licensed team assesses funding requirements, structures mandates and manages the capital raising process for wholesale clients. Commercial execution and licensed financial services remain distinct responsibilities.</p>
        </div>
      </div>
      <div aria-labelledby="gtm-examples-heading">
        <p className="text-xs uppercase tracking-[0.2em] text-primary mb-3">Market entry capabilities</p>
        <h4 id="gtm-examples-heading" className="font-serif text-3xl mb-8">Market entry support for your sector.</h4>
        <div className="grid md:grid-cols-2 gap-6">
          <article className="border border-primary/20 bg-background p-6 md:p-8">
            <h5 className="font-serif text-2xl mb-4">Enterprise ecommerce technology</h5>
            <p className="text-sm leading-relaxed text-muted-foreground">Regional market entry support for technology businesses helping enterprise merchants improve website performance and conversion. The approach combines positioning, enterprise sales and account development with retail trade media and industry events.</p>
          </article>
          <article className="border border-primary/20 bg-background p-6 md:p-8">
            <h5 className="font-serif text-2xl mb-4">Enterprise AI solutions</h5>
            <p className="text-sm leading-relaxed text-muted-foreground">Market entry support for businesses delivering enterprise AI systems. The approach focuses on commercial positioning, senior technology decision makers, enterprise sales and targeted communications around practical adoption.</p>
          </article>
        </div>
      </div>
      <div className="border-l-2 border-primary pl-6 space-y-3" data-testid="commercial-licence-context">
        <h4 className="font-serif text-xl">Commercial execution, supported by licensed capability.</h4>
        <p className="text-sm text-muted-foreground leading-relaxed">Spartan Capital Management Pty Ltd · Sydney · AFSL 514394, issued August 2019 · Wholesale clients only.</p>
        <p className="text-xs text-muted-foreground leading-relaxed">Licence authorisations include securities advice; general advice on basic deposit products, derivatives and managed investment schemes excluding investor directed portfolio services; dealing within the authorised product classes; and custodial or depository services excluding investor directed portfolio services. Services are subject to licence conditions and the agreed mandate.</p>
      </div>
      <a href="#contact" className="inline-flex items-center gap-3 border border-primary px-6 py-3 text-xs font-semibold uppercase tracking-widest text-primary hover:bg-primary hover:text-primary-foreground transition-colors" data-testid="link-commercial-enquiry">Discuss market entry and growth <ArrowRight className="w-4 h-4" /></a>
    </div>
  );
}
