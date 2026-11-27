import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import ChatWidget from "@/components/ChatWidget";
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { queryClient } from '@/lib/queryClient';
import '@/i18n/config';

import Home from '@/pages/Home';
import PitchDeck from '@/pages/PitchDeck';
import Kyc from '@/pages/Kyc';

const CENTRAL_ADMIN_URL = 'https://spartancapital.com.au/crm/ethereal-ai';

function AdminRedirect() {
  useEffect(() => {
    window.location.replace(CENTRAL_ADMIN_URL);
  }, []);

  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/pitch-deck" component={PitchDeck} />
      <Route path="/kyc" component={Kyc} />
      <Route path="/admin" component={AdminRedirect} />
      <Route path="/login" component={AdminRedirect} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const [location] = useLocation();

  return (
    <>
      <Router />
      <Toaster />
      {location !== '/pitch-deck' && <ChatWidget />}
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <AppContent />
        </WouterRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
