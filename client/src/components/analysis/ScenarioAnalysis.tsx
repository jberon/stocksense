import { TrendingUp, TrendingDown, BarChart3 } from "lucide-react";
import type { ScenarioAnalysisData } from "./types";
import { formatCurrency } from "./types";

export function ScenarioBar({ scenario, currentPrice }: { scenario: ScenarioAnalysisData; currentPrice: number }) {
  const min = scenario.bear.price;
  const max = scenario.bull.price;
  const range = max - min;
  if (range <= 0) return null;
  const currentPos = Math.max(0, Math.min(100, ((currentPrice - min) / range) * 100));
  const basePos = Math.max(0, Math.min(100, ((scenario.base.price - min) / range) * 100));

  return (
    <div data-testid="scenario-analysis">
      <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
        <BarChart3 className="h-4 w-4 text-muted-foreground" />
        12-Month Scenario Analysis
      </h4>
      <div className="relative mb-6">
        <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
          <div className="bg-destructive/40 rounded-full" style={{ width: `${basePos}%` }} />
          <div className="bg-warning/40 rounded-full" style={{ width: `${5}%` }} />
          <div className="bg-success/40 rounded-full" style={{ width: `${100 - basePos - 5}%` }} />
        </div>
        <div className="absolute top-0 h-3 w-0.5 bg-foreground" style={{ left: `${currentPos}%` }} title="Current price" />
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3 text-xs">
        <div>
          <div className="flex items-center gap-1 mb-1">
            <TrendingDown className="h-3 w-3 text-destructive" />
            <span className="font-medium text-destructive">Bear</span>
          </div>
          <p className="font-mono font-semibold">{formatCurrency(scenario.bear.price)}</p>
          <p className="text-muted-foreground mt-0.5">{scenario.bear.thesis}</p>
        </div>
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 mb-1">
            <span className="font-medium text-warning-foreground">Base</span>
          </div>
          <p className="font-mono font-semibold">{formatCurrency(scenario.base.price)}</p>
          <p className="text-muted-foreground mt-0.5">{scenario.base.thesis}</p>
        </div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-1 mb-1">
            <TrendingUp className="h-3 w-3 text-success" />
            <span className="font-medium text-success">Bull</span>
          </div>
          <p className="font-mono font-semibold">{formatCurrency(scenario.bull.price)}</p>
          <p className="text-muted-foreground mt-0.5">{scenario.bull.thesis}</p>
        </div>
      </div>
    </div>
  );
}
