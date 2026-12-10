import { useQuery, useMutation } from "@tanstack/react-query";
import { Eye, Plus, Trash2, TrendingUp, Loader2, Sparkles, Users, BarChart3, MessageSquare } from "lucide-react";
import { safeFixed } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { WatchlistItem, StockQuote } from "@shared/schema";

interface TrendingRecommendation {
  ticker: string;
  companyName: string;
  reason: string;
  source: string;
  category: "influencer" | "insider" | "momentum" | "social";
}

interface WatchlistProps {
  onSelectStock: (symbol: string, name: string) => void;
  selectedStock?: { symbol: string; name: string } | null;
}

const categoryConfig: Record<TrendingRecommendation["category"], { icon: typeof TrendingUp; label: string }> = {
  influencer: { icon: Users, label: "Influencer Pick" },
  insider: { icon: BarChart3, label: "Insider Activity" },
  momentum: { icon: TrendingUp, label: "Momentum" },
  social: { icon: MessageSquare, label: "Social Buzz" },
};

function WatchlistRow({ item, onSelect, onRemove }: { item: WatchlistItem; onSelect: () => void; onRemove: () => void }) {
  const { data: quote, isLoading } = useQuery<StockQuote>({
    queryKey: ["/api/stocks/quote", item.ticker],
    staleTime: 30000,
    refetchInterval: 30000,
  });

  return (
    <div
      className="flex items-center justify-between gap-2 py-2 px-2 rounded-md hover-elevate cursor-pointer"
      onClick={onSelect}
      data-testid={`watchlist-item-${item.ticker}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Badge variant="outline" className="shrink-0">{item.ticker}</Badge>
        <span className="text-sm text-muted-foreground truncate">{item.companyName}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {isLoading ? (
          <Skeleton className="h-4 w-16" />
        ) : quote ? (
          <div className="flex items-center gap-1">
            <span className="font-mono text-sm">${safeFixed(quote.currentPrice)}</span>
            <span className={`text-xs font-mono ${quote.changePercent >= 0 ? "text-success" : "text-destructive"}`}>
              {quote.changePercent >= 0 ? "+" : ""}{safeFixed(quote.changePercent)}%
            </span>
          </div>
        ) : null}
        <Button
          variant="ghost"
          size="icon"
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          data-testid={`button-remove-watchlist-${item.ticker}`}
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}

function TrendingRow({
  rec,
  onSelect,
  onAdd,
  isInWatchlist,
  isAdding,
}: {
  rec: TrendingRecommendation;
  onSelect: () => void;
  onAdd: () => void;
  isInWatchlist: boolean;
  isAdding: boolean;
}) {
  const config = categoryConfig[rec.category];
  const Icon = config.icon;

  return (
    <div
      className="py-2 px-2 rounded-md hover-elevate cursor-pointer"
      onClick={onSelect}
      data-testid={`trending-item-${rec.ticker}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Badge variant="outline" className="shrink-0">{rec.ticker}</Badge>
          <span className="text-sm truncate">{rec.companyName}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Badge variant="secondary" className="text-xs max-w-[120px] truncate">
            <Icon className="h-3 w-3 mr-1" />
            {rec.source}
          </Badge>
          {isInWatchlist ? (
            <Badge variant="secondary" className="text-xs">Watching</Badge>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => { e.stopPropagation(); onAdd(); }}
              disabled={isAdding}
              data-testid={`button-add-trending-${rec.ticker}`}
            >
              {isAdding ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
            </Button>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-1 pl-1 line-clamp-2">{rec.reason}</p>
    </div>
  );
}

export function Watchlist({ onSelectStock, selectedStock }: WatchlistProps) {
  const { toast } = useToast();

  const { data: watchlist = [], isLoading } = useQuery<WatchlistItem[]>({
    queryKey: ["/api/watchlist"],
  });

  const { data: trending = [], isLoading: trendingLoading } = useQuery<TrendingRecommendation[]>({
    queryKey: ["/api/watchlist/recommendations"],
    staleTime: 15 * 60 * 1000,
  });

  const addMutation = useMutation({
    mutationFn: async (data: { ticker: string; companyName: string }) => {
      const res = await apiRequest("POST", "/api/watchlist", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlist"] });
      toast({ title: "Added to Watchlist" });
    },
    onError: (error: Error) => {
      if (error.message.includes("409") || error.message.includes("Already")) {
        toast({ title: "Already in watchlist", variant: "destructive" });
      } else {
        toast({ title: "Failed to add", variant: "destructive" });
      }
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/watchlist/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlist"] });
      toast({ title: "Removed from Watchlist" });
    },
    onError: () => {
      toast({ title: "Failed to remove from watchlist", variant: "destructive" });
    },
  });

  const isWatching = selectedStock && watchlist.some(w => w.ticker === selectedStock.symbol);
  const watchlistTickers = new Set(watchlist.map(w => w.ticker));

  return (
    <Card data-testid="watchlist-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-base">Watchlist</CardTitle>
            {watchlist.length > 0 && (
              <Badge variant="secondary">{watchlist.length}</Badge>
            )}
          </div>
          {selectedStock && !isWatching && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => addMutation.mutate({ ticker: selectedStock.symbol, companyName: selectedStock.name })}
              disabled={addMutation.isPending}
              data-testid="button-add-watchlist"
            >
              {addMutation.isPending ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Plus className="h-3 w-3 mr-1" />}
              Watch {selectedStock.symbol}
            </Button>
          )}
          {selectedStock && isWatching && (
            <Badge variant="secondary" data-testid="badge-watching">Watching</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        ) : watchlist.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-2" data-testid="text-watchlist-empty">
            No stocks in your watchlist yet.
          </p>
        ) : (
          <div className="space-y-1">
            {watchlist.map(item => (
              <WatchlistRow
                key={item.id}
                item={item}
                onSelect={() => onSelectStock(item.ticker, item.companyName)}
                onRemove={() => removeMutation.mutate(item.id)}
              />
            ))}
          </div>
        )}

        <div className="mt-4 pt-4 border-t" data-testid="trending-section">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Trending with Traders</span>
          </div>
          {trendingLoading ? (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : trending.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-2">
              No trending picks available right now.
            </p>
          ) : (
            <div className="space-y-1">
              {trending.map(rec => (
                <TrendingRow
                  key={rec.ticker}
                  rec={rec}
                  onSelect={() => onSelectStock(rec.ticker, rec.companyName)}
                  onAdd={() => addMutation.mutate({ ticker: rec.ticker, companyName: rec.companyName })}
                  isInWatchlist={watchlistTickers.has(rec.ticker)}
                  isAdding={addMutation.isPending}
                />
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
