import { useEffect } from 'react';
import { Link, useParams } from 'wouter';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Logo } from '@/components/logo';
import { IllustrativeBadge } from '@/components/case-studies';
import { caseStudies, getCaseStudy } from '@/data/case-studies';

const homeCaseStudies = `${import.meta.env.BASE_URL}#case-studies`;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground font-sans antialiased">
      <header className="border-b border-foreground/10">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between gap-4">
          <a href={import.meta.env.BASE_URL} className="hover:opacity-80 transition-opacity" aria-label="Spartan Capital home"><Logo /></a>
          <a href={homeCaseStudies} className="inline-flex items-center gap-2 text-xs uppercase tracking-widest font-medium text-muted-foreground hover:text-primary focus-visible:text-primary focus-visible:outline-none transition-colors" data-testid="link-back-case-studies">
            <ArrowLeft className="w-3.5 h-3.5" /> All case studies
          </a>
        </div>
      </header>
      {children}
    </div>
  );
}

export default function CaseStudyPage() {
  const params = useParams<{ slug: string }>();
  const c = getCaseStudy(params.slug);
  useEffect(() => { window.scrollTo(0, 0); }, [params.slug]);

  if (!c) {
    return (
      <Shell>
        <main className="container mx-auto px-6 py-40 text-center max-w-xl">
          <p className="text-primary font-medium tracking-[0.2em] uppercase text-xs mb-6">Case study not found</p>
          <h1 className="font-serif text-4xl text-foreground mb-6">We could not find that composite.</h1>
          <p className="text-muted-foreground font-light mb-10">The link may be out of date. The full set of illustrative case studies is on the home page.</p>
          <a href={homeCaseStudies} className="inline-block border border-primary/50 text-primary px-8 py-3.5 text-xs uppercase tracking-widest font-semibold hover:bg-primary hover:text-primary-foreground transition-colors" data-testid="link-notfound-case-studies">View case studies</a>
        </main>
      </Shell>
    );
  }

  const idx = caseStudies.indexOf(c);
  const next = caseStudies[(idx + 1) % caseStudies.length];

  return (
    <Shell>
      <main>
        <section className="container mx-auto px-6 pt-20 pb-12 max-w-4xl text-center animate-in fade-in slide-in-from-bottom-4 duration-700 fill-mode-both">
          <IllustrativeBadge className="mb-8" />
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-5 font-medium">{c.sector} <span aria-hidden="true">/</span> {c.capability}</p>
          <h1 className="font-serif text-4xl md:text-6xl leading-tight text-foreground" data-testid="text-case-study-title">{c.title}</h1>
        </section>

        <figure className="container mx-auto px-6 max-w-5xl">
          <div className="border border-foreground/15 p-2">
            <div className="relative aspect-[21/9] overflow-hidden bg-muted">
              <img src={c.image} alt={c.imageAlt} className="w-full h-full object-cover grayscale-[35%]" />
              <div className="absolute inset-0 bg-primary/10 mix-blend-multiply" aria-hidden="true" />
            </div>
          </div>
          <figcaption className="mt-3 text-xs text-muted-foreground font-serif italic text-center">{c.imageCaption}</figcaption>
        </figure>

        <div className="container mx-auto px-6 max-w-3xl py-16">
          <div className="space-y-14">
            <section>
              <h2 className="text-primary font-medium tracking-[0.2em] uppercase text-xs mb-4">Client profile (anonymised)</h2>
              <p className="font-serif text-xl md:text-2xl text-foreground leading-relaxed">{c.profile}</p>
            </section>
            <section className="border-t border-foreground/10 pt-12">
              <h2 className="text-primary font-medium tracking-[0.2em] uppercase text-xs mb-4">Challenge</h2>
              <p className="text-muted-foreground font-light leading-relaxed text-lg">{c.challenge}</p>
            </section>
            <section className="border-t border-foreground/10 pt-12">
              <h2 className="text-primary font-medium tracking-[0.2em] uppercase text-xs mb-6">Spartan approach</h2>
              <ul className="space-y-5">
                {c.approach.map((a) => (
                  <li key={a} className="flex gap-4 text-muted-foreground font-light leading-relaxed">
                    <span className="mt-2.5 w-4 h-px bg-primary shrink-0" aria-hidden="true" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="border-t border-foreground/10 pt-12">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <h2 className="text-primary font-medium tracking-[0.2em] uppercase text-xs">Illustrative outcome</h2>
                <IllustrativeBadge />
              </div>
              <p className="text-muted-foreground font-light leading-relaxed text-lg">{c.outcome}</p>
              <p className="mt-4 text-xs text-muted-foreground/80 italic font-serif">Not an actual result. Shown to illustrate approach only.</p>
            </section>
          </div>

          <div className="mt-20 pt-10 border-t border-foreground/10 flex flex-col sm:flex-row gap-4 justify-between">
            <a href={homeCaseStudies} className="inline-flex items-center justify-center gap-2 border border-foreground/15 px-6 py-3 text-[10px] uppercase tracking-widest font-semibold text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors" data-testid="link-footer-back">
              <ArrowLeft className="w-3 h-3" /> Back to case studies
            </a>
            <Link href={`/case-studies/${next.slug}`} className="group inline-flex items-center justify-center gap-2 border border-primary/50 px-6 py-3 text-[10px] uppercase tracking-widest font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors" data-testid="link-next-case-study">
              Next: {next.sector} <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <p className="mt-10 text-xs text-muted-foreground/70 font-light text-center">Wholesale clients only. For live opportunities, <a href={`${import.meta.env.BASE_URL}#contact`} className="underline underline-offset-4 hover:text-primary">contact the firm</a>.</p>
        </div>
      </main>
    </Shell>
  );
}
