// Hook to track page views in single-page application
// Reference: blueprint:javascript_google_analytics

import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { trackPageView } from '../lib/analytics';

export const useAnalytics = () => {
  const [location] = useLocation();
  const prevLocationRef = useRef<string | null>(null);
  
  useEffect(() => {
    // index.html already queues the initial page view.
    if (prevLocationRef.current === null) {
      prevLocationRef.current = location;
      return;
    }

    // Track subsequent page views on location change
    if (location !== prevLocationRef.current) {
      trackPageView(location);
      prevLocationRef.current = location;
    }
  }, [location]);
};
