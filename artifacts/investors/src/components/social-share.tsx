import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Share2, Facebook, Twitter, Linkedin } from 'lucide-react';
import { apiUrl } from '@/lib/api-base';

const shareTitle = 'Spartan Capital: Wholesale Investment Opportunities';
const shareText =
  'Spartan Capital: financial advisory for wholesale investors. Capital raising, MIS and trustee services, and Asia Pacific market entry. AFSL 514394.';

function getBrowserType() {
  const ua = navigator.userAgent;
  if (ua.includes('Chrome') && !ua.includes('Edg')) return 'Chrome';
  if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Safari';
  if (ua.includes('Firefox')) return 'Firefox';
  if (ua.includes('Edg')) return 'Edge';
  if (ua.includes('Opera') || ua.includes('OPR')) return 'Opera';
  return 'Other';
}

function trackShare(platform: string) {
  fetch(apiUrl('/api/share-event'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ browserType: getBrowserType(), platform, product: 'spartan' }),
  }).catch(() => {});
}

export function SocialShare({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';

  const platforms = [
    {
      name: 'LinkedIn',
      icon: <Linkedin className="w-4 h-4" />,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      name: 'Twitter',
      icon: <Twitter className="w-4 h-4" />,
      href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`,
    },
    {
      name: 'Facebook',
      icon: <Facebook className="w-4 h-4" />,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
    {
      name: 'WhatsApp',
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
          <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.42.25-.7.25-1.3.18-1.42-.08-.13-.28-.2-.57-.35zM12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 1 1 8.38 4.63zM12.04.4C5.6.4.36 5.64.36 12.08c0 2.06.54 4.07 1.56 5.84L.26 23.79l5.99-1.57a11.63 11.63 0 0 0 5.79 1.54h.01c6.44 0 11.68-5.24 11.68-11.68 0-3.12-1.21-6.05-3.42-8.26A11.6 11.6 0 0 0 12.04.4z" />
        </svg>
      ),
      href: `https://wa.me/?text=${encodeURIComponent(shareTitle + ' ' + url)}`,
    },
  ];

  const share = (p: (typeof platforms)[number]) => {
    trackShare(p.name);
    window.open(p.href, '_blank', 'width=600,height=450');
    setOpen(false);
  };

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest text-primary hover:text-primary-foreground hover:bg-primary px-4 py-2.5 border border-primary/50 transition-colors font-semibold"
      >
        <Share2 className="w-3.5 h-3.5" />
        {t('share.button')}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full mb-2 left-0 bg-background border border-border shadow-lg p-2 flex gap-1 z-50">
            {platforms.map((p) => (
              <button
                key={p.name}
                onClick={() => share(p)}
                title={t('share.shareOn', { platform: p.name })}
                className="p-2.5 text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
              >
                {p.icon}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
