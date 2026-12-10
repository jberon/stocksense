import {
  TrendingUp,
  TrendingDown,
  Sparkles,
  Shield,
  PieChart,
  Activity,
  BarChart3,
  DollarSign,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PortfolioInsights } from "./types";

export function BenchmarkComparison({ insights }: { insights: PortfolioInsights }) {
  return (
    <Card data-testid="portfolio-strategy">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <CardTitle>AI Portfolio Strategy</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="p-4 bg-muted/30 rounded-lg">
          <p className="text-sm leading-relaxed" data-testid="text-overall-strategy">{insights.overallStrategy}</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <Shield className="h-4 w-4 text-muted-foreground" /> Concentration Risk
            </h4>
            <p className="text-sm text-muted-foreground">{insights.concentrationRisk}</p>
          </div>
          <div>
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <PieChart className="h-4 w-4 text-muted-foreground" /> Sector Exposure
            </h4>
            <p className="text-sm text-muted-foreground">{insights.sectorExposure}</p>
          </div>
        </div>

        {insights.riskAssessment && (
          <div>
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <Activity className="h-4 w-4 text-muted-foreground" /> Risk Assessment
            </h4>
            <p className="text-sm text-muted-foreground">{insights.riskAssessment}</p>
          </div>
        )}

        {insights.benchmarkAnalysis && (
          <div>
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <BarChart3 className="h-4 w-4 text-muted-foreground" /> Benchmark Analysis
            </h4>
            <p className="text-sm text-muted-foreground">{insights.benchmarkAnalysis}</p>
          </div>
        )}

        {insights.taxStrategy && (
          <div>
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <DollarSign className="h-4 w-4 text-muted-foreground" /> Tax Strategy
            </h4>
            <p className="text-sm text-muted-foreground">{insights.taxStrategy}</p>
          </div>
        )}

        {(insights.topPerformers || []).length > 0 && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold text-sm flex items-center gap-2 mb-2">
                <TrendingUp className="h-4 w-4 text-success" /> Top Performers
              </h4>
              <div className="flex gap-2 flex-wrap">
                {insights.topPerformers.map((item, i) => (
                  <Badge key={i} variant="secondary" className="bg-success/10 text-success">{item}</Badge>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-sm flex items-center gap-2 mb-2">
                <TrendingDown className="h-4 w-4 text-destructive" /> Underperformers
              </h4>
              <div className="flex gap-2 flex-wrap">
                {(insights.underperformers || []).map((item, i) => (
                  <Badge key={i} variant="secondary" className="bg-destructive/10 text-destructive">{item}</Badge>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
