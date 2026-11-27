import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import ChatWidget from "@/components/ChatWidget";
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import Home from '@/pages/home';
import Privacy from '@/pages/privacy';
import Terms from '@/pages/terms';
import Afsl from '@/pages/afsl';
import CaseStudyPage from '@/pages/case-study';
import { Route, Switch, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

function AdminRedirect() {
  useEffect(() => {
    window.location.replace(`${window.location.origin}/crm/`);
  }, []);

  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/terms" component={Terms} />
      <Route path="/afsl" component={Afsl} />
      <Route path="/case-studies/:slug" component={CaseStudyPage} />
      <Route path="/admin" component={AdminRedirect} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
        <ChatWidget />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
