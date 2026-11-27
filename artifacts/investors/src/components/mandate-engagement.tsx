import { ArrowRight } from 'lucide-react';

const steps = [
  {
    title: 'Start with a paid working session',
    body: 'A focused working session explores your funding needs, business traction and investor readiness. Together, we identify priorities and the right approach for your business.',
  },
  {
    title: 'Agree the mandate',
    body: 'We shape an advisory engagement around your objectives, target investors and preparation needs, with a clear scope and shared expectations.',
  },
  {
    title: 'Prepare and execute',
    body: 'Our team supports investor materials, data room preparation, targeted wholesale investor outreach, management meetings and coordination through to close.',
  },
];

export function MandateEngagement() {
  return (
    <section id="how-we-work" className="py-24 md:py-32 border-t border-foreground/5 bg-primary/[0.03] scroll-mt-24" aria-labelledby="mandate-heading">
      <div className="container mx-auto px-6 max-w-6xl">
        <div className="max-w-3xl mb-12">
          <p className="text-primary font-medium tracking-[0.2em] uppercase text-xs mb-4">Commercial mandates</p>
          <h2 id="mandate-heading" className="font-serif text-4xl md:text-5xl mb-6">Your capital raising mandate.</h2>
          <p className="text-lg text-muted-foreground leading-relaxed font-light">
            A professional capital raise starts with preparation and commitment. Our paid advisory engagements provide senior expertise, focused investor preparation and support through execution, tailored to your business and growth ambitions.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {steps.map((step) => (
            <article key={step.title} className="border-t border-primary/25 pt-6">
              <h3 className="font-serif text-2xl mb-4">{step.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{step.body}</p>
            </article>
          ))}
        </div>
        <div className="mt-10 max-w-3xl">
          <div>
            <h3 className="font-serif text-2xl mb-4">What your mandate covers</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">An investor strategy tailored to your funding objectives, business milestones and growth plans, focused on suitable wholesale investors.</p>
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">Agreed services can include structure advice, an information memorandum and teaser, data room preparation, named investor outreach, management meetings, book building, allocation recommendations, legal and trustee coordination, and first close mechanics.</p>
          </div>
        </div>
        <div className="mt-8 flex flex-col md:flex-row md:items-center gap-6 md:justify-between">
          <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
            Each mandate is tailored to the business and limited to the agreed scope. Timelines depend on readiness, diligence and investor decisions. Fees pay for professional services, not a guarantee of funding. Capital raising activity is directed to eligible wholesale investors.
          </p>
          <a href="#contact" className="shrink-0 inline-flex items-center justify-center gap-2 border border-primary px-6 py-3 text-xs uppercase tracking-widest font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors" data-testid="link-mandate-enquiry">
            Discuss a mandate <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  );
}
