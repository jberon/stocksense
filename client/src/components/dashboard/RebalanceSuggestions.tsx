import { useState } from "react";
import { Loader2, Scale } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { safeFixed } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface RebalanceSuggestion {
  ticker: string;
  action: string;
  currentAllocation: number;
  targetAllocation: number;
  reason: string;
}

interface RebalanceData {
  suggestions: RebalanceSuggestion[];
  summary: string;
  targetAllocations: Record<string, number>;
}

export function RebalanceSuggestions() {
  const { toast } = useToast();
  const [data, setData] = useState<RebalanceData | null>(null);

  const rebalanceMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/portfolio/rebalance");
      return response.json();
    },
    onSuccess: (result: RebalanceData) => {
      setData(result);
    },
    onError: (error: Error) => {
      toast({
        title: "Rebalancing Failed",
        description: error.message || "Could not generate rebalancing suggestions. Please try again.",
        variant: "destructive",
      });
    },
  });

  function getActionBadge(action: string) {
    const lower = action.toLowerCase();
    if (lower === "buy" || lower === "increase") {
      return <Badge variant="secondary" className="bg-success/15 text-success" data-testid={`badge-action-${lower}`}>{action}</Badge>;
    }
    if (lower === "sell" || lower === "reduce") {
      return <Badge variant="secondary" className="bg-destructive/15 text-destructive" data-testid={`badge-action-${lower}`}>{action}</Badge>;
    }
    return <Badge variant="secondary" data-testid={`badge-action-${lower}`}>{action}</Badge>;
  }

  return (
    <Card data-testid="card-rebalance-suggestions">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Rebalancing Suggestions</CardTitle>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => rebalanceMutation.mutate()}
            disabled={rebalanceMutation.isPending}
            data-testid="button-get-rebalancing-advice"
          >
            {rebalanceMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <Scale className="h-4 w-4 mr-1" />
            )}
            {rebalanceMutation.isPending ? "Analyzing..." : <><span className="hidden sm:inline">Get Rebalancing Advice</span><span className="sm:hidden">Rebalance</span></>}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {rebalanceMutation.isPending && (
          <div className="space-y-3" data-testid="rebalance-loading">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-5 w-12" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-full flex-1" />
              </div>
            ))}
          </div>
        )}
        {!rebalanceMutation.isPending && !data && (
          <p className="text-sm text-muted-foreground" data-testid="text-rebalance-empty">
            Click the button above to get AI-powered rebalancing suggestions for your portfolio.
          </p>
        )}
        {!rebalanceMutation.isPending && data && (
          <div className="space-y-4" data-testid="rebalance-results">
            <p className="text-sm text-muted-foreground" data-testid="text-rebalance-summary">{data.summary}</p>
            <div className="space-y-2">
              {data.suggestions.map((s, i) => (
                <div
                  key={`${s.ticker}-${i}`}
                  className="flex flex-col gap-1.5 p-3 rounded-lg border border-border"
                  data-testid={`rebalance-suggestion-${s.ticker.toLowerCase()}`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm" data-testid={`text-rebalance-ticker-${s.ticker.toLowerCase()}`}>{s.ticker}</span>
                      {getActionBadge(s.action)}
                    </div>
                    <div className="text-xs font-mono text-muted-foreground" data-testid={`text-rebalance-allocation-${s.ticker.toLowerCase()}`}>
                      {safeFixed(s.currentAllocation, 1)}% → {safeFixed(s.targetAllocation, 1)}%
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground" data-testid={`text-rebalance-reason-${s.ticker.toLowerCase()}`}>{s.reason}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
