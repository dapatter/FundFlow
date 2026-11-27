import { useEffect } from 'react';
import { Link } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { caseStudies, type CaseStudy } from '@/data/case-studies';

export function IllustrativeBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 border border-primary/30 bg-background/95 px-2.5 py-1 text-[9px] uppercase tracking-widest font-bold text-primary ${className}`}>
      <span className="w-1 h-1 rounded-full bg-primary" aria-hidden="true" />
      Illustrative composite
    </span>
  );
}

function CaseCard({ c }: { c: CaseStudy }) {
  return (
    <Link
      href={`/case-studies/${c.slug}`}
      className="group relative flex flex-col h-full border border-foreground/15 bg-primary/[0.02] transition-colors duration-500 hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4"
      data-testid={`card-case-study-${c.slug}`}
    >
      <div className="flex flex-col flex-1 m-2 border border-foreground/10 group-hover:border-primary/20 transition-colors duration-500">
        <div className="relative aspect-[16/9] overflow-hidden bg-muted">
          <img src={c.image} alt={c.imageAlt} loading="lazy" className="w-full h-full object-cover grayscale-[35%] transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]" />
          <div className="absolute inset-0 bg-primary/10 mix-blend-multiply" aria-hidden="true" />
          <IllustrativeBadge className="absolute top-3 left-3" />
        </div>
        <div className="flex flex-col flex-1 p-8 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-4 font-medium">{c.sector} <span aria-hidden="true">/</span> {c.capability}</p>
          <h3 className="font-serif text-2xl text-foreground mb-4 leading-snug">{c.title}</h3>
          <p className="text-sm text-muted-foreground font-light leading-relaxed">{c.summary}</p>
          <div className="mt-auto pt-8">
            <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest text-primary font-semibold border-b border-primary/0 group-hover:border-primary/60 pb-1 transition-colors">
              Read the composite <ArrowRight className="w-3 h-3 transition-transform duration-300 group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function CaseStudies() {
  useEffect(() => {
    if (window.location.hash === '#case-studies') {
      document.getElementById('case-studies')?.scrollIntoView();
    }
  }, []);
  return (
    <section id="case-studies" className="py-32 md:py-40 border-t border-foreground/5 bg-primary/[0.03]">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16 max-w-3xl mx-auto">
          <h2 className="font-serif text-4xl md:text-5xl mb-6 text-foreground">Case Studies</h2>
          <p className="text-primary font-medium tracking-[0.2em] uppercase text-xs mb-8">How we approach a mandate</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {caseStudies.map((c) => <CaseCard key={c.slug} c={c} />)}
        </div>
      </div>
    </section>
  );
}
