import { Activity, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { safeFixed } from "@/lib/format";
import type { PortfolioAnalysisResponse } from "./types";

export function RiskMetricsCard({ riskMetrics }: { riskMetrics: PortfolioAnalysisResponse["riskMetrics"] }) {
  return (
    <Card data-testid="risk-metrics-card">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          <CardTitle className="text-base">Portfolio Risk Metrics</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Portfolio Beta</p>
            <p className="text-xl font-bold font-mono" data-testid="text-portfolio-beta">{safeFixed(riskMetrics.portfolioBeta)}</p>
            <p className="text-xs text-muted-foreground">{riskMetrics.portfolioBeta > 1.2 ? "Higher than market" : riskMetrics.portfolioBeta < 0.8 ? "Lower than market" : "Near market"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Avg Correlation</p>
            <p className="text-xl font-bold font-mono" data-testid="text-avg-correlation">{safeFixed(riskMetrics.avgCorrelation)}</p>
            <p className="text-xs text-muted-foreground">{riskMetrics.avgCorrelation > 0.7 ? "High (low diversification)" : riskMetrics.avgCorrelation > 0.4 ? "Moderate" : "Good diversification"}</p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs text-muted-foreground mb-2">Top Correlated Pairs</p>
            <div className="space-y-1">
              {(riskMetrics.topCorrelations || []).slice(0, 3).map((pair, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="font-mono">{pair.stock1}/{pair.stock2}</span>
                  <Badge variant="secondary" className={`text-xs font-mono ${pair.correlation > 0.8 ? "bg-destructive/15 text-destructive" : ""}`}>
                    {safeFixed(pair.correlation)}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
        {riskMetrics.highCorrelationWarnings.length > 0 && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <p className="text-xs font-medium text-destructive flex items-center gap-1 mb-1">
              <AlertTriangle className="h-3 w-3" /> Correlation Warnings
            </p>
            {riskMetrics.highCorrelationWarnings.map((w, i) => (
              <p key={i} className="text-xs text-muted-foreground">{w}</p>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
