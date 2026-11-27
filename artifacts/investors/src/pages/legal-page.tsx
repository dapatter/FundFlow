import { useEffect, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '@/components/logo';

type LegalSection = {
  title: string;
  content: ReactNode;
};

type LegalPageProps = {
  title: string;
  intro?: ReactNode;
  sections: LegalSection[];
  lastUpdated?: string;
};

const homeUrl = import.meta.env.BASE_URL;

export function LegalPage({ title, intro, sections, lastUpdated }: LegalPageProps) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${title} | Spartan Capital`;
    return () => {
      document.title = previousTitle;
    };
  }, [title]);

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <header className="border-b border-foreground/10 bg-background">
        <div className="container mx-auto flex items-center justify-between px-6 py-6">
          <a href={homeUrl} aria-label="Spartan Capital home">
            <Logo />
          </a>
          <a
            href={homeUrl}
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </a>
        </div>
      </header>

      <main className="container mx-auto px-6 py-16 md:py-24">
        <article className="mx-auto max-w-3xl">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.25em] text-primary">
            Spartan Capital Management Pty Ltd
          </p>
          <h1 className="mb-10 font-serif text-4xl font-medium tracking-tight md:text-6xl">
            {title}
          </h1>

          {intro && (
            <div className="mb-12 space-y-5 border-b border-foreground/10 pb-12 text-base leading-8 text-muted-foreground">
              {intro}
            </div>
          )}

          <div className="space-y-12">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="mb-5 font-serif text-2xl font-medium md:text-3xl">
                  {section.title}
                </h2>
                <div className="space-y-5 text-sm leading-7 text-muted-foreground md:text-base md:leading-8">
                  {section.content}
                </div>
              </section>
            ))}
          </div>

          {lastUpdated && (
            <p className="mt-14 border-t border-foreground/10 pt-8 text-sm text-muted-foreground">
              Last updated {lastUpdated}
            </p>
          )}
        </article>
      </main>

      <footer className="border-t border-foreground/10 bg-primary/[0.03]">
        <div className="container mx-auto flex flex-col gap-4 px-6 py-8 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Spartan Capital Management Pty Ltd. All rights reserved.</p>
          <div className="flex gap-6">
            <a href={`${homeUrl}privacy`} className="transition-colors hover:text-primary">Privacy</a>
            <a href={`${homeUrl}terms`} className="transition-colors hover:text-primary">Terms</a>
            <a href={`${homeUrl}afsl`} className="transition-colors hover:text-primary">AFSL</a>
          </div>
        </div>
      </footer>
    </div>
  );
}