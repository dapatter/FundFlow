import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { GA_MEASUREMENT_ID, trackPageView } from '../lib/analytics';

describe('VTNAM analytics configuration', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('uses the confirmed ID and loads the Google tag only once', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html.match(/googletagmanager\.com\/gtag\/js/g)).toHaveLength(1);
    expect(html).toContain(`gtag('config', '${GA_MEASUREMENT_ID}')`);
    expect(GA_MEASUREMENT_ID).toBe('G-P89LQNO3PL');
  });

  it('tracks navigation without an environment variable', () => {
    const gtag = vi.fn();
    vi.stubGlobal('gtag', gtag);
    trackPageView('/investment-tables');
    expect(gtag).toHaveBeenCalledWith('config', GA_MEASUREMENT_ID, {
      page_path: '/investment-tables',
    });
  });
});
