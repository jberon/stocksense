import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { PasswordGate } from "@/components/PasswordGate";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import Home from "@/pages/Home";
import Compare from "@/pages/Compare";
import Analysis from "@/pages/Analysis";
import Budget from "@/pages/Budget";
import Intelligence from "@/pages/Intelligence";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Analysis} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/research" component={Home} />
      <Route path="/compare" component={Compare} />
      <Route path="/budget" component={Budget} />
      <Route path="/intelligence" component={Intelligence} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ErrorBoundary level="page">
          <PasswordGate>
            <Toaster />
            <Router />
          </PasswordGate>
        </ErrorBoundary>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
