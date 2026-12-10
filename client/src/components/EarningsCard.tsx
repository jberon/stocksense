import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Calendar, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { safeFixed } from "@/lib/format";
import type { EarningsData } from "@shared/schema";

interface EarningsCardProps {
  symbol: string;
}

export function EarningsCard({ symbol }: EarningsCardProps) {
  const { data, isLoading } = useQuery<EarningsData>({
    queryKey: [`/api/stocks/earnings/${symbol}`],
    enabled: !!symbol,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Earnings</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!data || data.earnings.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Earnings</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No earnings data available</p>
        </CardContent>
      </Card>
    );
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <Card data-testid="earnings-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Earnings History</CardTitle>
          </div>
          {data.nextEarningsDate && (
            <Badge variant="secondary" data-testid="badge-next-earnings">
              Next: {formatDate(data.nextEarningsDate)}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {data.earnings.slice(0, 4).map((earning, index) => {
            const beat = earning.surprise !== null && earning.surprise > 0;
            const miss = earning.surprise !== null && earning.surprise < 0;
            
            return (
              <div 
                key={index} 
                className="flex items-center justify-between gap-2 py-2 border-b last:border-0"
                data-testid={`earnings-row-${index}`}
              >
                <div>
                  <p className="text-sm font-medium">{formatDate(earning.fiscalDateEnding)}</p>
                  {earning.reportedDate && (
                    <p className="text-xs text-muted-foreground">Reported: {formatDate(earning.reportedDate)}</p>
                  )}
                </div>
                <div className="text-right flex items-center gap-1 sm:gap-2">
                  <div>
                    <p className="text-sm font-mono">
                      EPS: ${safeFixed(earning.reportedEPS)}
                    </p>
                    {earning.estimatedEPS !== null && (
                      <p className="text-xs text-muted-foreground">
                        Est: ${safeFixed(earning.estimatedEPS)}
                      </p>
                    )}
                  </div>
                  {beat && (
                    <Badge variant="default" className="bg-success text-success-foreground">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      Beat
                    </Badge>
                  )}
                  {miss && (
                    <Badge variant="destructive">
                      <TrendingDown className="h-3 w-3 mr-1" />
                      Miss
                    </Badge>
                  )}
                  {!beat && !miss && earning.surprise !== null && (
                    <Badge variant="secondary">
                      <Minus className="h-3 w-3 mr-1" />
                      Match
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
