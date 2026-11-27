// Google Analytics integration for tracking investor enquiries and UTM parameters
// Reference: blueprint:javascript_google_analytics

// Define the gtag function globally
declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
  }
}

// index.html owns loading and initial configuration. Keep this ID in sync.
export const GA_MEASUREMENT_ID = 'G-P89LQNO3PL';

// Track page views - useful for single-page applications
export const trackPageView = (url: string) => {
  if (typeof window === 'undefined' || !window.gtag) return;
  
  window.gtag('config', GA_MEASUREMENT_ID, {
    page_path: url
  });
};

// Track events with UTM parameters
export const trackEvent = (
  action: string, 
  category?: string, 
  label?: string, 
  value?: number,
  customParams?: Record<string, any>
) => {
  if (typeof window === 'undefined' || !window.gtag) return;
  
  window.gtag('event', action, {
    event_category: category,
    event_label: label,
    value: value,
    ...customParams,
  });
};

// Track investor conversion with full UTM attribution
export const trackInvestorConversion = (
  investmentValue: number,
  utmParams: {
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    referrer?: string;
  }
) => {
  if (typeof window === 'undefined' || !window.gtag) return;
  
  window.gtag('event', 'investor_registration', {
    event_category: 'investment',
    event_label: 'investor_enquiry',
    value: investmentValue,
    currency: 'USD',
    ...utmParams,
  });
};
