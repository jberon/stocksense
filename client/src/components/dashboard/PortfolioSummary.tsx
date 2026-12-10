import { useQuery } from "@tanstack/react-query";
import { DollarSign, TrendingUp, TrendingDown, Briefcase } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatPercent } from "@/lib/format";
import type { StockPosition } from "@shared/schema";

interface PortfolioSummaryProps {
  totalValue: number;
  totalCostBasis: number;
  totalGain: number;
  totalGainPercent: number;
  positionCount: number;
}

function BestWorstPerformer() {
  const { data: positions = [] } = useQuery<StockPosition[]>({
    queryKey: ["/api/portfolio"],
  });

  if (positions.length === 0) return null;

  const withGains = positions.map((p) => ({
    ...p,
    gainPercent: p.purchasePrice > 0 ? ((p.currentPrice - p.purchasePrice) / p.purchasePrice) * 100 : 0,
  }));
  const best = withGains.reduce((a, b) => (a.gainPercent > b.gainPercent ? a : b));

  return (
    <>
      <div className="flex items-center gap-2 mb-2">
        <TrendingUp className="h-4 w-4 text-success" />
        <p className="text-sm text-muted-foreground">Best Performer</p>
      </div>
      <p className="text-xl sm:text-2xl font-bold" data-testid="text-best-performer">{best.ticker}</p>
      <Badge variant="secondary" className="mt-1 bg-success/15 text-success">
        {formatPercent(best.gainPercent)}
      </Badge>
    </>
  );
}

export function PortfolioSummary({
  totalValue,
  totalCostBasis,
  totalGain,
  totalGainPercent,
  positionCount,
}: PortfolioSummaryProps) {
  const isPositive = totalGain >= 0;

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="portfolio-summary">
      <Card data-testid="card-total-value">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Portfolio Value</p>
          </div>
          <p className="text-xl sm:text-2xl font-bold font-mono" data-testid="text-portfolio-value">
            {formatCurrency(totalValue)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">{positionCount} positions</p>
        </CardContent>
      </Card>

      <Card data-testid="card-total-gain">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 mb-2">
            {isPositive ? (
              <TrendingUp className="h-4 w-4 text-success" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
            <p className="text-sm text-muted-foreground">Total Gain/Loss</p>
          </div>
          <p
            className={`text-xl sm:text-2xl font-bold font-mono ${isPositive ? "text-success" : "text-destructive"}`}
            data-testid="text-total-gain"
          >
            {isPositive ? "+" : ""}{formatCurrency(totalGain)}
          </p>
          <Badge
            variant="secondary"
            className={`mt-1 ${isPositive ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}
            data-testid="badge-total-gain-percent"
          >
            {formatPercent(totalGainPercent)}
          </Badge>
        </CardContent>
      </Card>

      <Card data-testid="card-cost-basis">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 mb-2">
            <Briefcase className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Cost Basis</p>
          </div>
          <p className="text-xl sm:text-2xl font-bold font-mono" data-testid="text-cost-basis">
            {formatCurrency(totalCostBasis)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Total invested</p>
        </CardContent>
      </Card>

      <Card data-testid="card-best-performer">
        <CardContent className="pt-6">
          <BestWorstPerformer />
        </CardContent>
      </Card>
    </div>
  );
}
