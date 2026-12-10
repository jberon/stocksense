import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Percent, Calendar } from "lucide-react";
import { safeFixed } from "@/lib/format";
import type { DividendData } from "@shared/schema";

interface DividendCardProps {
  symbol: string;
}

export function DividendCard({ symbol }: DividendCardProps) {
  const { data, isLoading } = useQuery<DividendData>({
    queryKey: [`/api/stocks/dividends/${symbol}`],
    enabled: !!symbol,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Dividends</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  const hasDividend = data && (data.dividendYield !== null || data.annualDividend !== null);

  if (!hasDividend) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Dividends</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">This stock does not pay dividends</p>
        </CardContent>
      </Card>
    );
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <Card data-testid="dividend-card">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary" />
          <CardTitle className="text-base">Dividend Information</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-muted/50 rounded-lg p-3">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Percent className="h-4 w-4" />
              <span className="text-xs">Dividend Yield</span>
            </div>
            <p className="text-lg font-bold" data-testid="text-dividend-yield">
              {data.dividendYield !== null ? `${safeFixed(data.dividendYield)}%` : "N/A"}
            </p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <DollarSign className="h-4 w-4" />
              <span className="text-xs">Annual Dividend</span>
            </div>
            <p className="text-lg font-bold" data-testid="text-annual-dividend">
              {data.annualDividend !== null ? `$${safeFixed(data.annualDividend)}` : "N/A"}
            </p>
          </div>
        </div>

        {data.exDividendDate && (
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              Ex-Dividend Date: <span className="font-medium text-foreground">{formatDate(data.exDividendDate)}</span>
            </span>
          </div>
        )}

        {data.dividendHistory && data.dividendHistory.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-2">Recent Dividends</p>
            <div className="space-y-2">
              {data.dividendHistory.slice(0, 4).map((div, index) => (
                <div 
                  key={index} 
                  className="flex items-center justify-between text-sm py-1 border-b last:border-0"
                  data-testid={`dividend-row-${index}`}
                >
                  <span className="text-muted-foreground">{formatDate(div.exDate)}</span>
                  <Badge variant="secondary" className="font-mono">
                    ${safeFixed(div.amount, 4)}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
