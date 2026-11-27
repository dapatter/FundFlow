import { Switch, Route, Router as WouterRouter } from "wouter";
import ChatWidget from "@/components/ChatWidget";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Admin from "@/pages/Admin";
import InvestmentTables from "@/pages/InvestmentTables";
import SubdivisionPlan from "@/pages/SubdivisionPlan";
import NorthNowraInfographic from "@/pages/NorthNowraInfographic";
import TrustStructure from "@/pages/TrustStructure";
import AdVideo from "@/pages/AdVideo";
import PitchDeck from "@/pages/PitchDeck";
import Apply from "@/pages/Apply";
import NotFound from "@/pages/not-found";
import "./i18n/config";
import { useEffect } from "react";
import { useAnalytics } from "./hooks/use-analytics";

function Router() {
  // Track page views when routes change
  useAnalytics();
  
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/admin" component={Admin} />
      <Route path="/investment-tables" component={InvestmentTables} />
      <Route path="/subdivision-plan" component={SubdivisionPlan} />
      <Route path="/north-nowra" component={NorthNowraInfographic} />
      <Route path="/trust-structure" component={TrustStructure} />
      <Route path="/video" component={AdVideo} />
      <Route path="/pitch-deck" component={PitchDeck} />
      <Route path="/apply" component={Apply} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  // Capture UTM parameters immediately on initial load and initialize Google Analytics
  useEffect(() => {
    // Capture UTM parameters from URL on first load and store in session
    const urlParams = new URLSearchParams(window.location.search);
    const utmSource = urlParams.get('utm_source');
    const utmMedium = urlParams.get('utm_medium');
    const utmCampaign = urlParams.get('utm_campaign');
    const referrer = document.referrer;

    // Only capture if not already stored in session
    if (!sessionStorage.getItem('__vtnam_traffic_source')) {
      let referralSource = 'Direct';
      if (utmSource) {
        referralSource = utmSource;
      } else if (referrer) {
        try {
          const referrerUrl = new URL(referrer);
          referralSource = referrerUrl.hostname;
        } catch {
          referralSource = 'Referral';
        }
      }

      const trafficData = {
        referralSource,
        utmSource: utmSource || undefined,
        utmMedium: utmMedium || undefined,
        utmCampaign: utmCampaign || undefined,
        referrer: referrer || undefined,
      };

      sessionStorage.setItem('__vtnam_traffic_source', JSON.stringify(trafficData));
    }

  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Toaster />
        <ChatWidget />
          <Router />
        </WouterRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
