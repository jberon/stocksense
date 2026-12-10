import { AlertTriangle, TrendingDown, Scissors, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatPercent } from "@/lib/format";
import type { EnrichedPosition } from "@/lib/portfolio-utils";

interface NeedsAttentionProps {
  losers: EnrichedPosition[];
  concentrated: EnrichedPosition[];
  taxLossHarvest: EnrichedPosition[];
}

export function NeedsAttention({ losers, concentrated, taxLossHarvest }: NeedsAttentionProps) {
  const tlhTickers = new Set(taxLossHarvest.map((p) => p.ticker));

  return (
    <Card data-testid="card-needs-attention">
      <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
        <AlertTriangle className="h-5 w-5 text-destructive" />
        <CardTitle className="text-base">Needs Attention</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {taxLossHarvest.length > 0 && (
          <div className="p-3 rounded-lg border border-border bg-muted/30" data-testid="tax-loss-harvest-section">
            <div className="flex items-center gap-2 mb-2">
              <Scissors className="h-4 w-4 text-chart-3" />
              <p className="text-sm font-medium">Tax-Loss Harvest Opportunities</p>
            </div>
            <div className="space-y-2">
              {taxLossHarvest.map((p) => (
                <div
                  key={p.id + "-tlh"}
                  className="flex items-center justify-between gap-4 p-2 rounded-md"
                  data-testid={`attention-tlh-${p.ticker.toLowerCase()}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm">{p.ticker}</span>
                        <Badge variant="secondary" className="text-xs">
                          <Clock className="h-3 w-3 mr-1" />
                          {p.isLongTerm ? "Long-term" : "Short-term"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Held {p.holdingDays} days · Loss of {formatCurrency(Math.abs(p.gain))}
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="bg-destructive/15 text-destructive shrink-0">
                    {formatPercent(p.gainPercent)}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
        {losers
          .filter((p) => !tlhTickers.has(p.ticker))
          .slice(0, 3)
          .map((p) => (
            <div
              key={p.id + "-loss"}
              className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border"
              data-testid={`attention-loss-${p.ticker.toLowerCase()}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <TrendingDown className="h-4 w-4 text-destructive shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold">{p.ticker}</p>
                  <p className="text-xs text-muted-foreground truncate">{p.companyName}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono text-sm text-destructive">{formatCurrency(p.gain)}</p>
                <Badge variant="secondary" className="bg-destructive/15 text-destructive">
                  {formatPercent(p.gainPercent)}
                </Badge>
              </div>
            </div>
          ))}
        {concentrated.map((p) => (
          <div
            key={p.id + "-conc"}
            className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border"
            data-testid={`attention-concentration-${p.ticker.toLowerCase()}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <AlertTriangle className="h-4 w-4 text-chart-4 shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold">{p.ticker}</p>
                <p className="text-xs text-muted-foreground">Concentration risk</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <Badge variant="secondary">{p.allocation.toFixed(1)}% of portfolio</Badge>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
