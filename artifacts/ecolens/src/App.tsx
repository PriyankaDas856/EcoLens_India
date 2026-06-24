import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Logger from "@/pages/logger";
import Greenwash from "@/pages/greenwash";
import Scorecard from "@/pages/scorecard";
import Login from "@/pages/login";
import WasteGuide from "@/pages/waste";
import EnergyAnalyser from "@/pages/energy";
import AppLayout from "@/components/layout/app-layout";
import { useEffect } from "react";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { supabaseEnabled } from "@/lib/supabase";

const queryClient = new QueryClient();

function ProtectedRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-primary text-2xl animate-pulse">🌿</div>
      </div>
    );
  }

  if (supabaseEnabled && !user) {
    return <Redirect to="/login" />;
  }

  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/logger" component={Logger} />
        <Route path="/greenwash" component={Greenwash} />
        <Route path="/scorecard" component={Scorecard} />
        <Route path="/waste" component={WasteGuide} />
        <Route path="/energy" component={EnergyAnalyser} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function Router() {
  const { user } = useAuth();

  return (
    <Switch>
      <Route path="/login">
        {supabaseEnabled && user ? <Redirect to="/" /> : <Login />}
      </Route>
      <Route>
        <ProtectedRoutes />
      </Route>
    </Switch>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
