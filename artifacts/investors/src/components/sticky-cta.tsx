import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, ArrowRight } from 'lucide-react';

export function StickyCta() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const form = document.getElementById('contact');
      const formInView = form ? form.getBoundingClientRect().top < window.innerHeight : false;
      setVisible(window.scrollY > 600 && !formInView);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (dismissed || !visible) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm bg-background border border-primary/30 shadow-2xl p-6 animate-in slide-in-from-bottom-4 fade-in duration-500">
      <button
        onClick={() => setDismissed(true)}
        aria-label={t('stickyCta.dismiss')}
        className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
      <p className="text-xs uppercase tracking-widest text-primary font-semibold mb-2">{t('stickyCta.label')}</p>
      <p className="font-serif text-xl text-foreground mb-1">{t('stickyCta.title')}</p>
      <p className="text-sm text-muted-foreground font-light mb-4">
        {t('stickyCta.body')}
      </p>
      <button
        onClick={() => {
          document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
          setVisible(false);
        }}
        className="w-full inline-flex justify-center items-center gap-2 bg-primary text-primary-foreground px-5 py-3 text-xs uppercase tracking-widest font-semibold hover:bg-primary/90 transition-colors"
      >
        {t('stickyCta.button')} <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
