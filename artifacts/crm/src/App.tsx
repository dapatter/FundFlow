import { QueryClient, QueryClientProvider, QueryCache } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { AppLayout } from '@/components/layout/app-layout';

import DashboardPage from '@/pages/dashboard';
import ContactsPage from '@/pages/contacts/index';
import ContactDetailPage from '@/pages/contacts/detail';
import CampaignsPage from '@/pages/campaigns';
import DealsPage from '@/pages/deals';
import SyncPage from '@/pages/sync';
import ClientsPage from '@/pages/clients/index';
import EtherealPage from '@/pages/ethereal';
import InvestorActivityPage from '@/pages/investor-activity';
import SocialPage from '@/pages/social';
import SpartanCapitalPage from '@/pages/spartan-capital';
import PortalPage from '@/pages/portal/index';
import { AdminGate } from '@/components/admin-gate';
import { toast } from '@/components/ui/use-toast';

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error: any) => {
      // Very basic 401 handling
      const isPortal = window.location.pathname.includes('/portal');
      if (!isPortal && (error?.status === 401 || error?.message?.includes("401") || error?.message?.includes("unauthorized") || error?.message?.includes("Session expired"))) {
        toast({
          variant: "destructive",
          title: "Session Expired",
          description: "Please log in via the admin panel.",
        });
      }
    },
  }),
});

function Router() {
  return (
    <Switch>
      <Route path="/portal" component={PortalPage} />
      <Route>
        <AdminGate>
          <AppLayout>
            <Switch>
              <Route path="/" component={DashboardPage} />
              <Route path="/overview" component={DashboardPage} />
              <Route path="/spartan-capital" component={SpartanCapitalPage} />
              <Route path="/vtnam-sports" component={InvestorActivityPage} />
              <Route path="/ethereal-ai" component={EtherealPage} />
              <Route path="/contacts" component={ContactsPage} />
              <Route path="/contacts/:id" component={ContactDetailPage} />
              <Route path="/campaigns" component={CampaignsPage} />
              <Route path="/deals" component={DealsPage} />
              <Route path="/clients" component={ClientsPage} />
              <Route path="/sync" component={SyncPage} />
              <Route path="/ethereal" component={EtherealPage} />
              <Route path="/investor-activity" component={InvestorActivityPage} />
              <Route path="/social" component={SocialPage} />
              <Route component={NotFound} />
            </Switch>
          </AppLayout>
        </AdminGate>
      </Route>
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
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
