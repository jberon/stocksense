import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Bell, BellRing, Plus, Trash2, ArrowUp, ArrowDown, Loader2, X } from "lucide-react";
import { safeFixed } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { PriceAlert } from "@shared/schema";

interface PriceAlertsProps {
  selectedStock?: { symbol: string; name: string; currentPrice: number } | null;
}

export function PriceAlerts({ selectedStock }: PriceAlertsProps) {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [targetPrice, setTargetPrice] = useState("");
  const [direction, setDirection] = useState<"above" | "below">("above");

  const { data: alerts = [], isLoading } = useQuery<PriceAlert[]>({
    queryKey: ["/api/alerts"],
    refetchInterval: 30000,
  });

  const { data: triggeredAlerts = [] } = useQuery<PriceAlert[]>({
    queryKey: ["/api/alerts/triggered"],
    refetchInterval: 15000,
  });

  const addMutation = useMutation({
    mutationFn: async (data: { ticker: string; companyName: string; targetPrice: number; direction: "above" | "below" }) => {
      const res = await apiRequest("POST", "/api/alerts", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
      setShowForm(false);
      setTargetPrice("");
      toast({ title: "Alert Created" });
    },
    onError: () => {
      toast({ title: "Failed to create alert", variant: "destructive" });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/alerts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/alerts/triggered"] });
    },
    onError: () => {
      toast({ title: "Failed to remove alert", variant: "destructive" });
    },
  });

  const clearTriggeredMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/alerts/clear-triggered");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/alerts/triggered"] });
    },
    onError: () => {
      toast({ title: "Failed to clear alerts", variant: "destructive" });
    },
  });

  const handleAddAlert = () => {
    if (!selectedStock || !targetPrice) return;
    const price = parseFloat(targetPrice);
    if (isNaN(price) || price <= 0) return;
    addMutation.mutate({
      ticker: selectedStock.symbol,
      companyName: selectedStock.name,
      targetPrice: price,
      direction,
    });
  };

  const activeAlerts = alerts.filter(a => !a.triggered);
  const newlyTriggered = triggeredAlerts.filter(t => !t.triggeredAt || new Date(t.triggeredAt).getTime() > Date.now() - 3600000);

  return (
    <Card data-testid="price-alerts-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            {newlyTriggered.length > 0 ? (
              <BellRing className="h-5 w-5 text-warning animate-pulse" />
            ) : (
              <Bell className="h-5 w-5 text-muted-foreground" />
            )}
            <CardTitle className="text-base">Price Alerts</CardTitle>
            {activeAlerts.length > 0 && (
              <Badge variant="secondary">{activeAlerts.length}</Badge>
            )}
          </div>
          {selectedStock && !showForm && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowForm(true)}
              data-testid="button-new-alert"
            >
              <Plus className="h-3 w-3 mr-1" />
              New Alert
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {newlyTriggered.length > 0 && (
          <div className="mb-4 space-y-2" data-testid="triggered-alerts">
            {newlyTriggered.map(alert => (
              <div
                key={alert.id}
                className="flex items-center justify-between gap-2 p-2 rounded-md bg-warning/10 border border-warning/20"
                data-testid={`triggered-alert-${alert.id}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <BellRing className="h-4 w-4 text-warning shrink-0" />
                  <span className="text-sm font-medium">{alert.ticker}</span>
                  <span className="text-xs text-muted-foreground">
                    hit ${safeFixed(alert.targetPrice)} ({alert.direction})
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeMutation.mutate(alert.id)}
                  data-testid={`button-dismiss-triggered-${alert.id}`}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => clearTriggeredMutation.mutate()}
              data-testid="button-clear-triggered"
            >
              Dismiss All
            </Button>
          </div>
        )}

        {showForm && selectedStock && (
          <div className="mb-4 p-3 rounded-md border space-y-3" data-testid="alert-form">
            <div className="flex items-center gap-2">
              <Badge variant="outline">{selectedStock.symbol}</Badge>
              <span className="text-xs text-muted-foreground">
                Current: ${safeFixed(selectedStock.currentPrice)}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Select value={direction} onValueChange={(v) => setDirection(v as "above" | "below")}>
                <SelectTrigger className="min-w-0 sm:w-[120px]" data-testid="select-direction">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="above">Goes above</SelectItem>
                  <SelectItem value="below">Goes below</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="number"
                placeholder="Target price"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                className="flex-1 min-w-[100px]"
                data-testid="input-target-price"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={handleAddAlert}
                disabled={addMutation.isPending || !targetPrice}
                data-testid="button-save-alert"
              >
                {addMutation.isPending ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : null}
                Save Alert
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setShowForm(false); setTargetPrice(""); }}
                data-testid="button-cancel-alert"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">
            {[...Array(2)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        ) : activeAlerts.length === 0 && newlyTriggered.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-no-alerts">
            No active alerts. Select a stock to set a price alert.
          </p>
        ) : (
          <div className="space-y-1">
            {activeAlerts.map(alert => (
              <div
                key={alert.id}
                className="flex items-center justify-between gap-2 py-2 px-2 rounded-md"
                data-testid={`alert-item-${alert.id}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {alert.direction === "above" ? (
                    <ArrowUp className="h-3 w-3 text-success shrink-0" />
                  ) : (
                    <ArrowDown className="h-3 w-3 text-destructive shrink-0" />
                  )}
                  <Badge variant="outline" className="shrink-0">{alert.ticker}</Badge>
                  <span className="text-sm text-muted-foreground truncate">
                    {alert.direction === "above" ? "above" : "below"} ${safeFixed(alert.targetPrice)}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeMutation.mutate(alert.id)}
                  data-testid={`button-remove-alert-${alert.id}`}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
