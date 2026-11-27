import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { transactions, type Transaction } from '@/data/deals';
import { ArrowRight, Loader2, CheckCircle2, AlertCircle, Linkedin, Twitter } from 'lucide-react';
import { Logo } from '@/components/logo';
import { SocialShare } from '@/components/social-share';
import { StickyCta } from '@/components/sticky-cta';
import { apiUrl } from '@/lib/api-base';
import { LanguageSelector } from '@/components/LanguageSelector';
import shaynePortrait from '@assets/image_1793181412239.png';
import darrenPortrait from '@assets/image_1793173909802.png';
import { CommercialPartners } from '@/components/commercial-partners';
import { MandateEngagement } from '@/components/mandate-engagement';
import { CaseStudies } from '@/components/case-studies';

// Maps a deal id to the translation namespace under `deals`.
function dealKey(id: string): 'ethereal' | 'vtnam' | 'completed' {
  if (id === 'ethereal') return 'ethereal';
  if (id === 'vtnam') return 'vtnam';
  return 'completed';
}

function Header() {
  const { t } = useTranslation();
  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-background/90 backdrop-blur-md border-b border-foreground/10">
      <div className="container mx-auto px-6 h-20 flex items-center justify-between gap-4">
        <a href="/" className="hover:opacity-80 transition-opacity block shrink-0">
          <Logo />
        </a>
        <nav className="hidden lg:flex items-center gap-5 text-xs font-medium tracking-widest uppercase text-muted-foreground">
          <a href="#platform" className="hover:text-primary transition-colors">{t('nav.platform')}</a>
          <a href="#services" className="hover:text-primary transition-colors">{t('nav.services')}</a>
          <a href="#how-we-work" className="hover:text-primary transition-colors">Mandates</a>
          <a href="#case-studies" className="hover:text-primary transition-colors" data-testid="link-nav-case-studies">Case Studies</a>
          <a href="#transactions" className="hover:text-primary transition-colors">{t('nav.transactions')}</a>
          <a href="#about" className="hover:text-primary transition-colors">{t('nav.approach')}</a>
          <a href="#contact" className="hover:text-primary transition-colors">{t('nav.contact')}</a>
        </nav>
        <div className="flex items-center gap-3 shrink-0">
          <LanguageSelector />
          <a href="/crm/portal" className="hidden sm:inline-block bg-primary text-primary-foreground px-5 py-2.5 text-xs uppercase tracking-widest font-semibold hover:bg-primary/90 transition-colors">
            {t('nav.investorPortal')}
          </a>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const { t } = useTranslation();
  return (
    <section className="pt-48 pb-32 md:pt-64 md:pb-40 px-6 container mx-auto flex flex-col items-center text-center">
      <div className="max-w-4xl animate-in fade-in slide-in-from-bottom-8 duration-1000 ease-out fill-mode-both">
        <h1 className="font-serif text-5xl md:text-7xl lg:text-8xl leading-tight mb-8 font-medium text-foreground">
          {t('hero.titleLine1')} <br className="hidden md:block"/>
          <span className="text-primary italic">{t('hero.titleLine2')}</span>
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed font-light">
          {t('hero.subtitle')}
        </p>
        <div className="mt-10 flex justify-center">
          <SocialShare />
        </div>
      </div>
    </section>
  );
}

function PlatformStrip() {
  const { t } = useTranslation();
  return (
    <section id="platform" className="border-y border-foreground/5 bg-primary/[0.03] py-20">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-center divide-y md:divide-y-0 md:divide-x divide-foreground/10">
          <div className="px-6 space-y-4">
            <h3 className="font-serif text-2xl text-foreground">{t('platform.item1Title')}</h3>
            <p className="text-sm text-muted-foreground font-light leading-relaxed">
              {t('platform.item1Body')}
            </p>
          </div>
          <div className="px-6 space-y-4 pt-12 md:pt-0">
            <h3 className="font-serif text-2xl text-foreground">{t('platform.item2Title')}</h3>
            <p className="text-sm text-muted-foreground font-light leading-relaxed">
              {t('platform.item2Body')}
            </p>
          </div>
          <div className="px-6 space-y-4 pt-12 md:pt-0">
            <h3 className="font-serif text-2xl text-foreground">{t('platform.item3Title')}</h3>
            <p className="text-sm text-muted-foreground font-light leading-relaxed">
              {t('platform.item3Body')}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Tombstone({ deal, onRegisterInterest }: { deal: Transaction, onRegisterInterest: (slug: string) => void }) {
  const { t } = useTranslation();
  const isCompleted = deal.status === 'COMPLETED';
  const dealSlug = deal.id === 'ethereal' ? 'ethereal-ai' : deal.id === 'vtnam' ? 'vtnam-sports' : '';
  const k = dealKey(deal.id);

  const promoterKey = deal.promoterText.includes('financial advisor')
    ? 'tombstone.promoter.financialAdvisor'
    : 'tombstone.promoter.exclusiveAdvisor';

  const companyName = t(`deals.${k}.companyName`);
  const description = t(`deals.${k}.description`);
  const amount = t(`deals.${k}.amount`);
  const returns = deal.returns ? t(`deals.${k}.returns`) : '';

  return (
    <div className={`relative flex flex-col group border h-full transition-colors duration-500 min-h-[480px]
      ${isCompleted ? 'border-foreground/10 bg-transparent' : 'border-foreground/20 bg-primary/[0.02] hover:border-primary/50'}`}>

      <div className={`flex flex-col flex-1 m-2 border p-8 text-center
        ${isCompleted ? 'border-foreground/5' : 'border-foreground/10 group-hover:border-primary/20 transition-colors duration-500'}`}>

        <div className="flex-1 flex flex-col justify-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-6 font-medium">
            {t('tombstone.recordNotice')}
          </p>

          <p className="text-sm italic text-muted-foreground mb-4 font-serif">
            {t('tombstone.spartanPrefix')} <br/> {t(promoterKey)}
          </p>

          <h3 className={`font-serif text-2xl md:text-3xl font-medium mb-6 ${isCompleted ? 'text-muted-foreground' : 'text-foreground'}`}>
            {companyName}
          </h3>

          <p className="text-sm text-foreground mb-2 px-4">
            {description}
          </p>

          <p className="text-sm font-medium text-primary mt-4 mb-2">
            {amount}
          </p>
          {deal.returns && (
            <p className="text-xs text-muted-foreground tracking-wide mb-8">
              {returns}
            </p>
          )}
        </div>

        <div className="mt-auto pt-8 border-t border-foreground/10 flex flex-col items-center">
          <div className="flex items-center gap-3 mb-6">
            <span className={`w-1.5 h-1.5 rounded-full ${isCompleted ? 'bg-muted' : 'bg-primary'}`} />
            <span className="text-xs uppercase tracking-widest font-semibold text-muted-foreground">
              {t(`tombstone.status.${deal.status}`)} {deal.date}
            </span>
          </div>

          {deal.href && !isCompleted && (
            <div className="flex flex-col sm:flex-row items-stretch justify-center gap-3 w-full">
              <a
                href={deal.href}
                className="flex-1 inline-flex justify-center items-center gap-2 text-[10px] uppercase tracking-widest text-primary hover:text-primary-foreground hover:bg-primary px-4 py-2.5 border border-primary transition-colors font-semibold"
              >
                {t('tombstone.viewOffering')} <ArrowRight className="w-3 h-3" />
              </a>
              <button
                onClick={() => onRegisterInterest(dealSlug)}
                className="flex-1 inline-flex justify-center items-center text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground px-4 py-2.5 border border-foreground/10 hover:border-foreground/30 bg-primary/[0.03] hover:bg-primary/[0.06] transition-colors font-semibold cursor-pointer"
              >
                {t('tombstone.registerInterest')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Services() {
  const { t } = useTranslation();
  const services = [
    { title: t('services.item1Title'), body: t('services.item1Body') },
    { title: t('services.item2Title'), body: t('services.item2Body') },
    { title: t('services.item3Title'), body: t('services.item3Body') },
    { title: t('services.item4Title'), body: t('services.item4Body') },
  ];
  return (
    <section id="services" className="py-32 border-t border-foreground/5">
      <div className="container mx-auto px-6">
        <div className="text-center mb-20">
          <h2 className="font-serif text-4xl md:text-5xl mb-6 text-foreground">{t('services.sectionTitle')}</h2>
          <p className="text-primary font-medium tracking-[0.2em] uppercase text-xs">{t('services.sectionSubtitle')}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-foreground/10 max-w-5xl mx-auto border border-foreground/10">
          {services.map((s) => (
            <div key={s.title} className="bg-background p-10 md:p-12 space-y-4">
              <h3 className="font-serif text-2xl text-foreground">{s.title}</h3>
              <p className="text-sm text-muted-foreground font-light leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-16 text-center">
          <a href="#contact" className="inline-block border border-primary/50 text-primary px-8 py-3.5 text-xs uppercase tracking-widest font-semibold hover:bg-primary hover:text-primary-foreground transition-colors">
            {t('services.cta')}
          </a>
        </div>
      </div>
    </section>
  );
}

function Transactions({ onRegisterInterest }: { onRegisterInterest: (slug: string) => void }) {
  const { t } = useTranslation();
  return (
    <section id="transactions" className="py-32 md:py-40 container mx-auto px-6">
      <div className="text-center mb-20 animate-in fade-in slide-in-from-bottom-4 duration-1000 ease-out fill-mode-both" style={{ animationDelay: '200ms' }}>
        <h2 className="font-serif text-4xl md:text-5xl mb-6 text-foreground">{t('transactions.sectionTitle')}</h2>
        <div className="flex flex-col items-center gap-5">
          <p className="text-primary font-medium tracking-[0.2em] uppercase text-xs">{t('transactions.sectionSubtitle')}</p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 border border-primary/30 bg-primary/5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-[9px] uppercase tracking-widest text-primary font-bold">{t('transactions.wholesaleBadge')}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 max-w-5xl mx-auto">
        {transactions.map(deal => (
          <Tombstone key={deal.id} deal={deal} onRegisterInterest={onRegisterInterest} />
        ))}
      </div>

      <div className="mt-20 text-center">
        <p className="text-sm text-muted-foreground font-serif italic">
          {t('transactions.footnote')}
        </p>
      </div>
    </section>
  );
}

// Order must match the marketEntry.countries arrays in the locale files.
const COUNTRY_CODES = ['au', 'sg', 'hk', 'my', 'vn', 'gb', 'us', 'in', 'id'];

function MarketEntry() {
  const { t } = useTranslation();
  const countries = t('marketEntry.countries', { returnObjects: true }) as string[];
  return (
    <section id="market-entry" className="py-32 border-t border-foreground/5">
      <div className="container mx-auto px-6">
        <div className="max-w-3xl mx-auto text-center space-y-8">
          <p className="text-primary font-medium tracking-[0.2em] uppercase text-xs">{t('marketEntry.label')}</p>
          <h2 className="font-serif text-4xl md:text-5xl text-foreground">{t('marketEntry.title')}</h2>
          <p className="text-muted-foreground font-light leading-relaxed text-lg">
            {t('marketEntry.body')}
          </p>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-8 pt-4">
            {Array.isArray(countries) && countries.map((c, i) => (
              <div key={c} className="flex flex-col items-center gap-3 w-24">
                <div className="w-20 h-20 rounded-full border border-primary/30 bg-primary/5 flex items-center justify-center">
                  <div
                    className="w-11 h-11"
                    style={{
                      backgroundImage: `url(${import.meta.env.BASE_URL}flags/${COUNTRY_CODES[i]}.svg)`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      maskImage: `url(${import.meta.env.BASE_URL}maps/${COUNTRY_CODES[i]}.svg)`,
                      WebkitMaskImage: `url(${import.meta.env.BASE_URL}maps/${COUNTRY_CODES[i]}.svg)`,
                      maskRepeat: 'no-repeat',
                      WebkitMaskRepeat: 'no-repeat',
                      maskSize: 'contain',
                      WebkitMaskSize: 'contain',
                      maskPosition: 'center',
                      WebkitMaskPosition: 'center',
                    }}
                  />
                </div>
                <span className="text-[0.65rem] uppercase tracking-widest text-primary font-semibold text-center leading-tight">
                  {c}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-4">
            <a
              href="https://www.linkedin.com/in/darrenpatterson1/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block border border-primary/50 text-primary px-8 py-3.5 text-xs uppercase tracking-widest font-semibold hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              {t('marketEntry.cta')}
            </a>
          </div>
        </div>
        <div className="max-w-4xl mx-auto mt-16">
          <CommercialPartners />
        </div>
      </div>
    </section>
  );
}

function About() {
  const { t } = useTranslation();
  return (
    <section id="about" className="py-32 bg-primary/[0.03] border-t border-foreground/5">
      <div className="container mx-auto px-6">
        <div className="max-w-4xl mx-auto text-center space-y-10">
          <div className="font-serif text-3xl md:text-5xl text-foreground">
            {t('about.headlineLine1')}<br/>{t('about.headlineLine2')}
          </div>
          <p className="text-muted-foreground font-light leading-relaxed text-lg md:text-xl">
            {t('about.bodyBeforeHighlight')}<span className="text-foreground">{t('about.bodyHighlight')}</span>{t('about.bodyAfterHighlight')}
          </p>
          <div className="pt-8 border-t border-foreground/10 max-w-2xl mx-auto space-y-4">
            <p className="text-primary font-medium tracking-[0.2em] uppercase text-xs">{t('about.leadershipLabel')}</p>
            <img
              src={darrenPortrait}
              alt="Darren Patterson"
              width={192}
              height={192}
              loading="lazy"
              className="w-40 h-40 sm:w-48 sm:h-48 mx-auto rounded-full object-cover"
              data-testid="img-darren-patterson"
            />
            <h3 className="font-serif text-2xl text-foreground">{t('about.leaderName')}<span className="block mt-2 text-muted-foreground text-base font-sans font-light">{t('about.leaderRole')}</span></h3>
            <blockquote className="font-serif italic text-foreground/80 text-lg leading-relaxed">
              {t('about.leaderQuote')}
            </blockquote>
            <p className="text-sm text-muted-foreground font-light leading-relaxed">
              {t('about.leaderBio1')}
            </p>
            <div className="pt-2" data-testid="market-entry-highlight">
              <p className="text-primary font-medium tracking-[0.2em] uppercase text-xs mb-3">{t('about.marketEntryLabel')}</p>
              <div className="flex flex-wrap justify-center gap-2">
                {([
                  ['🇦🇺', 'marketEntryAustralia'],
                  ['🇪🇺', 'marketEntryEurope'],
                  ['🇺🇸', 'marketEntryUS'],
                  ['🌏', 'marketEntryAsia'],
                ] as const).map(([flag, key]) => (
                  <span
                    key={key}
                    className="inline-flex items-center gap-2 rounded-full border border-foreground/10 bg-background px-3 py-1.5 text-xs text-foreground/80"
                  >
                    <span aria-hidden="true">{flag}</span>
                    {t(`about.${key}`)}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground font-light">{t('about.marketEntryNote')}</p>
            </div>
            <p className="text-sm text-muted-foreground font-light leading-relaxed">
              {t('about.leaderBio2')}
            </p>
            <a href="https://www.linkedin.com/in/darrenpatterson1/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-primary hover:text-primary/80 transition-colors font-semibold">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.55C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.72C24 .77 23.2 0 22.22 0z"/></svg>
              {t('about.linkedin')}
            </a>
          </div>
          <article className="pt-10 border-t border-foreground/10 max-w-2xl mx-auto flex flex-col items-center gap-4 text-center" data-testid="team-shayne-arundell">
            <img
              src={shaynePortrait}
              alt="Shayne Arundell"
              width={192}
              height={192}
              loading="lazy"
              className="w-40 h-40 sm:w-48 sm:h-48 shrink-0 object-cover rounded-full border border-primary/15"
              data-testid="img-shayne-arundell"
            />
            <div>
              <h3 className="font-serif text-2xl text-foreground text-center" data-testid="text-shayne-name">Shayne Arundell</h3>
              <p className="mt-2 text-center text-muted-foreground text-base font-sans font-light" data-testid="text-shayne-role">Chief Commercial Officer</p>
              <blockquote className="mt-5 font-serif italic text-foreground/80 text-lg leading-relaxed">
                “A technology company entering a new region needs two things: customers, and the capital to go and get them.”
              </blockquote>
              <div className="mt-5 space-y-4 text-sm text-muted-foreground leading-relaxed">
                <p>Shayne Arundell leads Spartan&apos;s commercial business: go to market for European and US technology companies entering Asia Pacific, and for Asian technology companies entering Australia. He works as a Global Commercial Partner to a number of companies that do not compete with one another, increasing their TCV through network and experience. When an expansion needs funding, the raise is originated through Spartan&apos;s licensed team, with the customer pipeline as the evidence.</p>
                <p>Shayne brings fifteen years of building commercial businesses for US listed technology companies, and most recently he led the Australian go to market for a European AI consultancy.</p>
                <p>He has built the commercial motions that take AI products from enterprise pilot to production, scaled AI fluent sales teams, and worked with executive teams on adoption rather than experimentation.</p>
                <p>Shayne holds a BA from the University of Technology Sydney and an MBA from Macquarie Business School.</p>
              </div>
              <div className="mt-6">
                <p className="text-primary font-medium tracking-[0.2em] uppercase text-xs">{t('about.marketEntryLabel')}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {([
                    ['🇦🇺 🇳🇿', 'ANZ'],
                    ['🇸🇬', 'Singapore'],
                    ['🇨🇳', 'China'],
                    ['🇯🇵', 'Japan'],
                    ['🇮🇳', 'India'],
                    ['🇵🇭', 'Philippines'],
                    ['🇻🇳', 'Vietnam'],
                  ] as const).map(([flag, market]) => (
                    <span key={market} className="inline-flex items-center gap-2 rounded-full border border-foreground/10 bg-background px-3 py-1.5 text-xs text-foreground/80">
                      <span aria-hidden="true">{flag}</span>
                      {market}
                    </span>
                  ))}
                </div>
              </div>
              <a href="https://www.linkedin.com/in/arundell/" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-primary hover:text-primary/80 transition-colors font-semibold" data-testid="link-shayne-linkedin">
                {t('about.linkedin')}
              </a>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function EnquiryForm({ selectedDeal, onDealChange }: { selectedDeal: string, onDealChange: (s: string) => void }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMessage('');

    const formData = new FormData(e.currentTarget);
    const email = String(formData.get('email') ?? '').trim();
    // Same shape zod's .email() enforces server-side: one @, no spaces, and a dot in the domain.
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus('error');
      setErrorMessage(t('form.invalidEmail'));
      return;
    }
    const data = {
      name: formData.get('name'),
      email,
      phone: formData.get('phone'),
      company: formData.get('company'),
      dealSlug: formData.get('dealSlug'),
      message: formData.get('message'),
    };

    try {
      const res = await fetch(apiUrl('/api/investors/enquiry'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(result.error || t('form.submitError'));
      }

      setStatus('success');
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err.message || t('form.genericError'));
    }
  };

  if (status === 'success') {
    return (
      <div className="border border-foreground/10 bg-primary/[0.02] p-8 text-center flex flex-col items-center justify-center min-h-[500px]">
        <CheckCircle2 className="w-12 h-12 text-primary mb-6" />
        <h4 className="font-serif text-2xl text-foreground mb-3">{t('form.successTitle')}</h4>
        <p className="text-sm text-muted-foreground font-light mb-8 max-w-sm mx-auto">
          {t('form.successMessage')}
        </p>
        <button
          onClick={() => setStatus('idle')}
          className="text-[10px] uppercase tracking-widest text-primary hover:text-primary-foreground hover:bg-primary px-5 py-2.5 border border-primary transition-colors font-semibold"
        >
          {t('form.submitAnother')}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 border border-foreground/10 bg-primary/[0.02] p-8 lg:p-10">
      <div className="mb-8">
        <h3 className="font-serif text-3xl text-foreground mb-3">{t('form.title')}</h3>
        <p className="text-xs text-primary tracking-widest uppercase font-semibold">{t('form.subtitle')}</p>
      </div>

      {status === 'error' && (
        <div className="p-4 border border-destructive/30 bg-destructive/10 text-destructive text-sm flex items-start gap-3">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground">{t('form.fullName')}</label>
          <input required name="name" type="text" className="w-full bg-background border border-foreground/10 px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary transition-colors" />
        </div>
        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground">{t('form.email')}</label>
          <input required name="email" type="email" className="w-full bg-background border border-foreground/10 px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary transition-colors" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground">{t('form.phone')}</label>
          <input name="phone" type="tel" className="w-full bg-background border border-foreground/10 px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary transition-colors" />
        </div>
        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground">{t('form.company')}</label>
          <input name="company" type="text" className="w-full bg-background border border-foreground/10 px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary transition-colors" />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] uppercase tracking-widest text-muted-foreground">{t('form.interestedOpportunity')}</label>
        <select
          name="dealSlug"
          value={selectedDeal}
          onChange={(e) => onDealChange(e.target.value)}
          className="w-full bg-background border border-foreground/10 px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary transition-colors appearance-none"
        >
          <option value="">{t('form.generalEnquiry')}</option>
          <option value="ethereal-ai">Ethereal.AI</option>
          <option value="vtnam-sports">VTNAM Sports</option>
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] uppercase tracking-widest text-muted-foreground">{t('form.message')}</label>
        <textarea name="message" rows={3} className="w-full bg-background border border-foreground/10 px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary transition-colors resize-none"></textarea>
      </div>

      <button
        type="submit"
        disabled={status === 'loading'}
        className="w-full mt-2 bg-primary text-primary-foreground px-5 py-4 text-xs uppercase tracking-widest font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-3"
      >
        {status === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : t('form.submit')}
      </button>
    </form>
  );
}

function Footer({ selectedDeal, onDealChange }: { selectedDeal: string, onDealChange: (s: string) => void }) {
  const { t } = useTranslation();
  return (
    <footer id="contact" className="border-t border-foreground/10 bg-primary/[0.03] pt-24 pb-12">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 mb-24">
          <div>
            <Logo className="mb-12" />

            <div className="space-y-8 text-sm text-muted-foreground font-light mb-16">
              <div>
                <p className="text-foreground font-medium mb-2 uppercase tracking-widest text-xs">{t('footer.sydneyOffice')}</p>
                <p>{t('footer.addressLine1')}</p>
                <p>{t('footer.addressLine2')}</p>
              </div>
              <div>
                <p className="text-foreground font-medium mb-2 uppercase tracking-widest text-xs">{t('footer.contact')}</p>
                <p><a href="tel:+61282268592" className="hover:text-primary transition-colors">+61 (02) 8226 8592</a></p>
                <p><a href="mailto:contact@spartancapital.com.au" className="hover:text-primary transition-colors">contact@spartancapital.com.au</a></p>
                <p><a href="https://spartancapital.com.au" className="hover:text-primary transition-colors">spartancapital.com.au</a></p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="https://x.com/dapatter75"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow Darren Patterson on X"
                  className="inline-flex items-center gap-2 border border-primary/50 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-widest text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <Twitter className="h-3.5 w-3.5" />
                  @dapatter75
                </a>
                <a
                  href="https://www.linkedin.com/company/spartan-capital-management-limited"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow Spartan Capital Management Pty Ltd on LinkedIn"
                  className="inline-flex items-center gap-2 border border-primary/50 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-widest text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <Linkedin className="h-3.5 w-3.5" />
                  LinkedIn
                </a>
                <SocialShare />
              </div>
            </div>

            <div className="space-y-5 max-w-lg text-[11px] text-muted-foreground/50 leading-relaxed font-light">
              <p className="text-primary/80 font-medium">
                {t('footer.entity')}
              </p>
              <p>
                <strong className="text-muted-foreground/80 font-medium">{t('footer.disclaimerLabel')}</strong> {t('footer.disclaimerText')}
              </p>
              <p>
                <strong className="text-muted-foreground/80 font-medium">{t('footer.generalAdviceLabel')}</strong> {t('footer.generalAdviceText')}
              </p>
              <p>
                <strong className="text-muted-foreground/80 font-medium">{t('footer.noOfferLabel')}</strong> {t('footer.noOfferText')}
              </p>
            </div>
          </div>

          <div>
            <EnquiryForm selectedDeal={selectedDeal} onDealChange={onDealChange} />
          </div>
        </div>

        <div className="border-t border-foreground/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground/40 font-light">
          <p>{t('footer.copyright', { year: new Date().getFullYear() })}</p>
          <div className="flex items-center gap-6">
            <a href={`${import.meta.env.BASE_URL}privacy`} className="hover:text-primary transition-colors">Privacy</a>
            <a href={`${import.meta.env.BASE_URL}terms`} className="hover:text-primary transition-colors">Terms</a>
            <a href={`${import.meta.env.BASE_URL}afsl`} className="hover:text-primary transition-colors">AFSL</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function Home() {
  const [selectedDeal, setSelectedDeal] = useState<string>('');

  const handleRegisterInterest = (dealSlug: string) => {
    setSelectedDeal(dealSlug);
    const contactSection = document.getElementById('contact');
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background text-foreground font-sans selection:bg-primary/30 antialiased overflow-x-hidden">
      <Header />
      <StickyCta />
      <main>
        <Hero />
        <About />
        <MarketEntry />
        <PlatformStrip />
        <Services />
        <MandateEngagement />
        <CaseStudies />
        <Transactions onRegisterInterest={handleRegisterInterest} />
      </main>
      <Footer selectedDeal={selectedDeal} onDealChange={setSelectedDeal} />
    </div>
  );
}
