import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/layout/AppLayout";
import Dashboard from "@/pages/Dashboard";
import Inbox from "@/pages/Inbox";
import Leads from "@/pages/Leads";
import Qualification from "@/pages/Qualification";
import Automations from "@/pages/Automations";
import FollowupSequences from "@/pages/FollowupSequences";
import KnowledgeBase from "@/pages/KnowledgeBase";
import ChatWidget from "@/pages/ChatWidget";
import Integrations from "@/pages/Integrations";
import AISettings from "@/pages/AISettings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/inbox" component={Inbox} />
        <Route path="/leads" component={Leads} />
        <Route path="/qualification" component={Qualification} />
        <Route path="/automations" component={Automations} />
        <Route path="/followup-sequences" component={FollowupSequences} />
        <Route path="/knowledge-base" component={KnowledgeBase} />
        <Route path="/chat-widget" component={ChatWidget} />
        <Route path="/integrations" component={Integrations} />
        <Route path="/ai-settings" component={AISettings} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
