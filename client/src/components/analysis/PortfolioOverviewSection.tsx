import { TrendingUp, TrendingDown, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PortfolioAnalysisResponse } from "./types";
import { formatCurrency, formatPercent, formatRelativeTime, formatTimestamp } from "./types";

export function PortfolioSummaryHeader({
  portfolio,
  generatedAt,
  benchmark,
}: {
  portfolio: PortfolioAnalysisResponse["portfolio"];
  generatedAt: string;
  benchmark: PortfolioAnalysisResponse["benchmark"];
}) {
  const isPositive = portfolio.totalGain > 0;
  const isAlpha = benchmark.portfolioAlpha > 0;

  return (
    <Card data-testid="portfolio-summary-header">
      <CardContent className="p-6">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 sm:gap-6">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Portfolio Value</p>
            <p className="text-lg sm:text-2xl font-bold font-mono" data-testid="text-portfolio-value">{formatCurrency(portfolio.totalValue)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Cost Basis</p>
            <p className="text-lg sm:text-2xl font-bold font-mono">{formatCurrency(portfolio.totalCostBasis)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Total Gain/Loss</p>
            <div className={`flex items-center gap-2 ${isPositive ? "text-success" : "text-destructive"}`}>
              {isPositive ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
              <p className="text-lg sm:text-2xl font-bold font-mono" data-testid="text-portfolio-gain">{formatCurrency(Math.abs(portfolio.totalGain))}</p>
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Return</p>
            <Badge variant="secondary" className={`text-sm sm:text-lg px-2 sm:px-3 py-0.5 sm:py-1 ${isPositive ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`} data-testid="badge-portfolio-return">
              {formatPercent(portfolio.totalGainPercent)}
            </Badge>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">vs S&P 500</p>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className={`text-sm sm:text-lg px-2 sm:px-3 py-0.5 sm:py-1 ${isAlpha ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`} data-testid="badge-alpha">
                {formatPercent(benchmark.portfolioAlpha)}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">SPY: {formatPercent(benchmark.spyReturn)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border flex-wrap">
          <span className="text-xs text-muted-foreground">{portfolio.positionCount} positions</span>
          <div className="flex items-center gap-1.5">
            <Clock className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground" data-testid="text-analysis-timestamp" title={formatTimestamp(generatedAt)}>
              Last analyzed {formatRelativeTime(generatedAt)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
