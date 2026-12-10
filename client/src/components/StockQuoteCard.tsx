import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { StockQuote } from "@shared/schema";

interface StockQuoteCardProps {
  quote: StockQuote | null;
  isLoading?: boolean;
}

function formatNumber(num: number | undefined, decimals = 2): string {
  if (num === undefined) return "N/A";
  return num.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function formatLargeNumber(num: number | undefined): string {
  if (num === undefined) return "N/A";
  if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
  if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
  return `$${num.toLocaleString()}`;
}

export function StockQuoteCard({ quote, isLoading }: StockQuoteCardProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-48" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-12 w-32" />
          <div className="grid grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i}>
                <Skeleton className="h-4 w-16 mb-1" />
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!quote) {
    return null;
  }

  const isPositive = quote.change > 0;
  const isNegative = quote.change < 0;

  return (
    <Card data-testid="stock-quote-card">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <CardTitle className="text-2xl font-bold">{quote.symbol}</CardTitle>
            <p className="text-sm text-muted-foreground">{quote.companyName}</p>
          </div>
          <Badge
            variant="secondary"
            className={`${
              isPositive
                ? "bg-success/15 text-success border-success/30"
                : isNegative
                ? "bg-destructive/15 text-destructive border-destructive/30"
                : ""
            }`}
            data-testid="price-change-badge"
          >
            {isPositive ? (
              <TrendingUp className="h-3 w-3 mr-1" />
            ) : isNegative ? (
              <TrendingDown className="h-3 w-3 mr-1" />
            ) : (
              <Minus className="h-3 w-3 mr-1" />
            )}
            {isPositive ? "+" : ""}{formatNumber(quote.change)} ({isPositive ? "+" : ""}{formatNumber(quote.changePercent)}%)
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-6">
          <span className="text-2xl sm:text-3xl lg:text-4xl font-bold font-mono" data-testid="text-current-price">
            ${formatNumber(quote.currentPrice)}
          </span>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Open</p>
            <p className="font-medium font-mono">${formatNumber(quote.open)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Previous Close</p>
            <p className="font-medium font-mono">${formatNumber(quote.previousClose)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Day Range</p>
            <p className="font-medium font-mono">${formatNumber(quote.low)} - ${formatNumber(quote.high)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Volume</p>
            <p className="font-medium font-mono">{quote.volume?.toLocaleString() || "N/A"}</p>
          </div>
          {quote.marketCap && (
            <div>
              <p className="text-xs text-muted-foreground">Market Cap</p>
              <p className="font-medium font-mono">{formatLargeNumber(quote.marketCap)}</p>
            </div>
          )}
          {quote.peRatio && (
            <div>
              <p className="text-xs text-muted-foreground">P/E Ratio</p>
              <p className="font-medium font-mono">{formatNumber(quote.peRatio)}</p>
            </div>
          )}
          {quote.week52High && quote.week52Low && (
            <div className="col-span-2 sm:col-span-3">
              <p className="text-xs text-muted-foreground">52-Week Range</p>
              <p className="font-medium font-mono">${formatNumber(quote.week52Low)} - ${formatNumber(quote.week52High)}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
