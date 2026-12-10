import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { TrendingUp } from "lucide-react";
import { safeFixed } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface MarketMover {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
}

interface MarketMoversData {
  gainers: MarketMover[];
  losers: MarketMover[];
}

export function MarketMovers() {
  const { data, isLoading } = useQuery<MarketMoversData>({
    queryKey: ["/api/market/movers"],
    refetchInterval: 60000,
  });

  if (!isLoading && (!data || (data.gainers.length === 0 && data.losers.length === 0))) {
    return null;
  }

  return (
    <Card data-testid="card-market-movers">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <CardTitle className="text-base">Market Movers</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-5 w-12" />
                <Skeleton className="h-4 w-24 flex-1" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {data && data.gainers.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-2" data-testid="text-top-gainers-heading">Top Gainers</h3>
                <div className="space-y-1.5">
                  {data.gainers.map((mover) => (
                    <Link key={mover.symbol} href={`/research?symbol=${encodeURIComponent(mover.symbol)}&name=${encodeURIComponent(mover.name)}`}>
                      <div
                        className="flex items-center gap-2 p-2 rounded-md hover-elevate cursor-pointer"
                        data-testid={`mover-gainer-${mover.symbol.toLowerCase()}`}
                      >
                        <Badge variant="secondary" className="shrink-0 font-mono text-xs" data-testid={`badge-gainer-${mover.symbol.toLowerCase()}`}>
                          {mover.symbol}
                        </Badge>
                        <span className="text-sm truncate flex-1 text-muted-foreground">{mover.name}</span>
                        <span className="text-sm font-mono shrink-0 hidden sm:inline">${safeFixed(mover.price)}</span>
                        <span className="text-xs font-mono font-medium text-success shrink-0" data-testid={`text-gainer-change-${mover.symbol.toLowerCase()}`}>
                          +{safeFixed(mover.changePercent)}%
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {data && data.losers.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-2" data-testid="text-top-losers-heading">Top Losers</h3>
                <div className="space-y-1.5">
                  {data.losers.map((mover) => (
                    <Link key={mover.symbol} href={`/research?symbol=${encodeURIComponent(mover.symbol)}&name=${encodeURIComponent(mover.name)}`}>
                      <div
                        className="flex items-center gap-2 p-2 rounded-md hover-elevate cursor-pointer"
                        data-testid={`mover-loser-${mover.symbol.toLowerCase()}`}
                      >
                        <Badge variant="secondary" className="shrink-0 font-mono text-xs" data-testid={`badge-loser-${mover.symbol.toLowerCase()}`}>
                          {mover.symbol}
                        </Badge>
                        <span className="text-sm truncate flex-1 text-muted-foreground">{mover.name}</span>
                        <span className="text-sm font-mono shrink-0 hidden sm:inline">${safeFixed(mover.price)}</span>
                        <span className="text-xs font-mono font-medium text-destructive shrink-0" data-testid={`text-loser-change-${mover.symbol.toLowerCase()}`}>
                          {safeFixed(mover.changePercent)}%
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
