import { createContext, useContext, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, TrendingUp, PieChart, Activity, Wallet, Lock } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import type { PublicUser } from "@shared/schema";

export const ME_KEY = ["/api/auth/me"];
// Set once this browser has signed in, so returning visitors land on "Sign in" instead of "Create account".
const RETURNING_KEY = "stocksense_returning";

async function fetchMe(): Promise<PublicUser | null> {
  const res = await fetch("/api/auth/me", { credentials: "include" });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`Failed to check sign-in (${res.status})`);
  return res.json();
}

const CurrentUserContext = createContext<PublicUser | null>(null);

export function useCurrentUser(): PublicUser | null {
  return useContext(CurrentUserContext);
}

// Switch the signed-in user in place. queryClient.clear() would also remove the
// "who am I" query that AuthGate is watching, so the screen would not change until
// a reload. Drop everything else (it belonged to the previous user) and update that
// one query instead.
function setSignedInUser(user: PublicUser | null) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_KEY[0] });
  queryClient.setQueryData(ME_KEY, user);
}

export async function signOut() {
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  setSignedInUser(null);
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading, error } = useQuery({ queryKey: ME_KEY, queryFn: fetchMe, staleTime: Infinity });

  // If any API call comes back 401 (e.g. session expired), go back to the sign-in screen.
  useEffect(() => {
    return queryClient.getQueryCache().subscribe((event) => {
      const err = event.query.state.error as Error | null;
      if (event.type === "updated" && err?.message?.startsWith("401") && event.query.queryKey[0] !== ME_KEY[0]) {
        setSignedInUser(null);
      }
    });
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <p className="text-sm text-destructive">{(error as Error).message}</p>
      </div>
    );
  }

  if (!user) return <SignInScreen />;

  return <CurrentUserContext.Provider value={user}>{children}</CurrentUserContext.Provider>;
}

function SignInScreen() {
  const [mode, setMode] = useState<"login" | "signup">(() =>
    localStorage.getItem(RETURNING_KEY) ? "login" : "signup",
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (mode === "signup" && password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || "Something went wrong. Please try again.");
        return;
      }
      localStorage.setItem(RETURNING_KEY, "1");
      // Both endpoints answer with the signed-in user, so show the app straight away.
      setSignedInUser(body as PublicUser);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid gap-8 md:grid-cols-2 md:items-center">
        <section className="space-y-6 text-center md:text-left">
          <div className="flex items-center gap-3 justify-center md:justify-start">
            <div className="rounded-full bg-primary/10 p-3">
              <TrendingUp className="h-7 w-7 text-primary" />
            </div>
            <span className="text-2xl font-bold" data-testid="text-brand">StockSense AI</span>
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight">Understand your investments in plain English.</h1>
            <p className="text-muted-foreground">
              Track your portfolio, get AI analysis of your holdings, follow market risks, and plan your monthly budget. Free to use.
            </p>
          </div>
          <ul className="space-y-3 text-sm text-left max-w-sm mx-auto md:mx-0">
            <li className="flex gap-3"><PieChart className="h-5 w-5 text-primary shrink-0" /> AI portfolio review with risks, opportunities, and rebalancing ideas</li>
            <li className="flex gap-3"><Activity className="h-5 w-5 text-primary shrink-0" /> Live market briefing: Fed outlook, geopolitics, sector moves</li>
            <li className="flex gap-3"><Wallet className="h-5 w-5 text-primary shrink-0" /> Budget tracker that shows how much you can invest each month</li>
            <li className="flex gap-3"><Lock className="h-5 w-5 text-primary shrink-0" /> Your data is private to your account</li>
          </ul>
        </section>
      <Card className="w-full max-w-sm mx-auto">
        <CardHeader className="text-center space-y-1">
          <CardTitle className="text-xl">{mode === "signup" ? "Create your free account" : "Welcome back"}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {mode === "login" ? "Sign in to see your portfolio" : "Takes 10 seconds. No email needed."}
          </p>
        </CardHeader>
        <CardContent>
          <Tabs value={mode} onValueChange={(v) => { setMode(v as "login" | "signup"); setError(""); }} className="mb-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signup" data-testid="tab-signup">Create account</TabsTrigger>
              <TabsTrigger value="login" data-testid="tab-login">Sign in</TabsTrigger>
            </TabsList>
          </Tabs>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                data-testid="input-username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                data-testid="input-password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {mode === "signup" && <p className="text-xs text-muted-foreground">At least 8 characters.</p>}
            </div>
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="confirm">Confirm password</Label>
                <Input
                  id="confirm"
                  data-testid="input-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
            )}
            {error && <p data-testid="text-error" className="text-sm text-destructive">{error}</p>}
            <Button
              data-testid="button-submit-auth"
              type="submit"
              className="w-full"
              disabled={loading || !username.trim() || !password}
            >
              {loading ? "Please wait..." : mode === "login" ? "Sign in" : "Create free account"}
            </Button>
          </form>
        </CardContent>
      </Card>
      </div>
      <p className="fixed bottom-3 inset-x-0 text-center text-xs text-muted-foreground px-4">
        For informational purposes only. Not investment advice.
      </p>
    </div>
  );
}
