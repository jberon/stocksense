import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { safeFixed } from "@/lib/format";

interface MarketIndex {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
}

interface SectorData {
  symbol: string;
  name: string;
  changePercent: number;
  price: number;
}

const SHORT_INDEX_NAMES: Record<string, string> = {
  "S&P 500": "S&P 500",
  "NASDAQ Composite": "NASDAQ",
  "Dow Jones": "Dow Jones",
  "Russell 2000": "Russell 2000",
};

export function MarketOverview() {
  const { data: indices, isLoading: indicesLoading, isError: indicesError } = useQuery<MarketIndex[]>({
    queryKey: ["/api/market/overview"],
    refetchInterval: 60000,
  });

  const { data: sectors, isLoading: sectorsLoading, isError: sectorsError } = useQuery<SectorData[]>({
    queryKey: ["/api/market/sectors"],
    refetchInterval: 60000,
  });

  const isLoading = indicesLoading || sectorsLoading;

  if (!isLoading && (indicesError || !indices?.length) && (sectorsError || !sectors?.length)) {
    return null;
  }

  const maxSectorChange = sectors
    ? Math.max(...sectors.map((s) => Math.abs(s.changePercent)), 0.01)
    : 1;

  return (
    <Card data-testid="market-overview">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          <CardTitle className="text-base">Market Overview</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Major Indices</h3>
          {isLoading ? (
            <div className="grid grid-cols-2 gap-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-muted/30 rounded-lg p-3 space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-5 w-16" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {indices?.map((index) => {
                const isPositive = index.changePercent >= 0;
                const cleanSymbol = index.symbol.replace("^", "");
                const shortName = SHORT_INDEX_NAMES[index.name] || index.name;
                return (
                  <div
                    key={index.symbol}
                    className="bg-muted/30 rounded-lg p-3"
                    data-testid={`index-card-${cleanSymbol}`}
                  >
                    <p className="text-xs font-medium text-muted-foreground">{shortName}</p>
                    <p className="font-mono font-semibold text-sm mt-1">
                      {index.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      {isPositive ? (
                        <TrendingUp className="h-3 w-3 text-success" />
                      ) : (
                        <TrendingDown className="h-3 w-3 text-destructive" />
                      )}
                      <span
                        className={`text-xs font-mono font-medium ${
                          isPositive ? "text-success" : "text-destructive"
                        }`}
                      >
                        {isPositive ? "+" : ""}{safeFixed(index.changePercent)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Sector Performance</h3>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-4 w-14" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {sectors?.map((sector) => {
                const isPositive = sector.changePercent >= 0;
                const barWidth = Math.max((Math.abs(sector.changePercent) / maxSectorChange) * 100, 2);
                return (
                  <div
                    key={sector.symbol}
                    className="flex items-center gap-3"
                    data-testid={`sector-row-${sector.symbol}`}
                  >
                    <span className="text-sm max-w-[120px] sm:max-w-[160px] shrink-0 truncate">{sector.name}</span>
                    <div className="flex-1 bg-muted/30 rounded-full h-2.5">
                      <div
                        className={`h-2.5 rounded-full transition-all ${isPositive ? "bg-success" : "bg-destructive"}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <span
                      className={`text-xs font-mono font-medium w-14 text-right shrink-0 ${
                        isPositive ? "text-success" : "text-destructive"
                      }`}
                    >
                      {isPositive ? "+" : ""}{safeFixed(sector.changePercent)}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
