import {
  RefreshCw,
  Loader2,
  BarChart3,
  Cpu,
  Eye,
  Lightbulb,
  ShoppingCart,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { TechInsightsResponse } from "@/components/analysis/types";
import { formatCurrency } from "@/components/analysis/types";

const sentimentConfig = {
  bullish: { label: "Bullish", className: "bg-success/15 text-success" },
  cautious: { label: "Cautious", className: "bg-warning/15 text-warning-foreground" },
  bearish: { label: "Bearish", className: "bg-destructive/15 text-destructive" },
};

const convictionConfig = {
  high: { label: "High Conviction", className: "bg-primary/15 text-primary" },
  medium: { label: "Medium Conviction", className: "bg-muted-foreground/15 text-muted-foreground" },
};

export function TechInsiderSection({
  data,
  isLoading,
  onGenerate,
  hasPortfolio,
}: {
  data: TechInsightsResponse | undefined;
  isLoading: boolean;
  onGenerate: () => void;
  hasPortfolio: boolean;
}) {
  if (!data && !isLoading) {
    return (
      <Card data-testid="tech-insider-prompt">
        <CardContent className="p-8 text-center">
          <Cpu className="h-12 w-12 mx-auto text-primary mb-4" />
          <h3 className="text-lg font-semibold mb-2">Tech Insider Analysis</h3>
          <p className="text-sm text-muted-foreground mb-1 max-w-md mx-auto">
            Get a Silicon Valley insider's take on your holdings, plus stock recommendations you might be missing.
          </p>
          <p className="text-xs text-muted-foreground mb-6">Typically takes 15-30 seconds.</p>
          <Button onClick={onGenerate} disabled={!hasPortfolio} data-testid="button-run-tech-insights">
            <Cpu className="h-4 w-4 mr-2" /> Get Insider Analysis
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <div>
              <p className="font-medium">Consulting the tech insider...</p>
              <p className="text-sm text-muted-foreground">Analyzing industry trends, competitive dynamics, and finding opportunities</p>
            </div>
          </div>
          <div className="mt-6 space-y-4">
            <Skeleton className="h-20 w-full" />
            <div className="grid sm:grid-cols-2 gap-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6" data-testid="tech-insider-results">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold" data-testid="text-insider-heading">Tech Insider Analysis</h2>
            <p className="text-xs text-muted-foreground">Silicon Valley perspective on your portfolio</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onGenerate} data-testid="button-refresh-tech-insights">
          <RefreshCw className="h-4 w-4 mr-1" /> Refresh
        </Button>
      </div>

      <Card data-testid="insider-verdict">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Insider Verdict</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed" data-testid="text-insider-verdict">{data.insiderVerdict}</p>
        </CardContent>
      </Card>

      {data.holdingInsights.length > 0 && (
        <Card data-testid="holding-insights">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Insider Takes on Your Holdings</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.holdingInsights.map((insight) => {
              const sentCfg = sentimentConfig[insight.insiderSentiment] || sentimentConfig.cautious;
              return (
                <div key={insight.symbol} className="p-4 rounded-lg bg-muted/30 space-y-2" data-testid={`insider-take-${insight.symbol}`}>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="font-bold font-mono">{insight.symbol}</span>
                      <Badge variant="secondary" className={`text-xs ${sentCfg.className}`}>{sentCfg.label}</Badge>
                    </div>
                    {insight.oneLineVerdict && (
                      <span className="text-xs text-muted-foreground italic">{insight.oneLineVerdict}</span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{insight.insiderTake}</p>
                  {insight.catalysts.length > 0 && (
                    <div className="flex gap-2 flex-wrap pt-1">
                      {insight.catalysts.map((c, i) => (
                        <Badge key={`${insight.symbol}-catalyst-${i}`} variant="secondary" className="text-xs font-normal">{c}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {data.stockRecommendations.length > 0 && (
        <Card data-testid="stock-recommendations">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Stocks Worth Buying</CardTitle>
              <Badge variant="secondary">{data.stockRecommendations.length} picks</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.stockRecommendations.map((rec) => {
                const convCfg = convictionConfig[rec.conviction] || convictionConfig.medium;
                return (
                  <div key={rec.symbol} className="p-4 rounded-lg bg-muted/30 space-y-3 flex flex-col" data-testid={`stock-rec-${rec.symbol}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-bold font-mono text-lg">{rec.symbol}</span>
                          <ArrowUpRight className="h-4 w-4 text-success" />
                        </div>
                        <p className="text-xs text-muted-foreground">{rec.companyName}</p>
                      </div>
                      <div className="text-right">
                        {rec.currentPrice > 0 && (
                          <p className="font-mono font-semibold text-sm">~{formatCurrency(rec.currentPrice)}</p>
                        )}
                        <Badge variant="secondary" className={`text-xs mt-1 ${convCfg.className}`}>{convCfg.label}</Badge>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-xs w-fit">{rec.category}</Badge>
                    <p className="text-sm text-muted-foreground flex-1">{rec.whyBuy}</p>
                    {rec.catalysts.length > 0 && (
                      <div>
                        <p className="text-xs font-medium mb-1 flex items-center gap-1"><Lightbulb className="h-3 w-3" /> Catalysts</p>
                        <ul className="space-y-1">
                          {rec.catalysts.map((c, i) => (
                            <li key={`${rec.symbol}-catalyst-${i}`} className="text-xs text-muted-foreground flex items-start gap-1.5">
                              <CheckCircle2 className="h-3 w-3 text-success flex-shrink-0 mt-0.5" />
                              {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {rec.risks.length > 0 && (
                      <div>
                        <p className="text-xs font-medium mb-1 flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> Risks</p>
                        <ul className="space-y-1">
                          {rec.risks.map((r, i) => (
                            <li key={`${rec.symbol}-risk-${i}`} className="text-xs text-muted-foreground flex items-start gap-1.5">
                              <XCircle className="h-3 w-3 text-destructive flex-shrink-0 mt-0.5" />
                              {r}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {data.trendWatchlist.length > 0 && (
        <Card data-testid="trend-watchlist">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Tech Trends to Watch</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.trendWatchlist.map((trend) => (
                <div key={trend.trend} className="p-4 rounded-lg bg-muted/30" data-testid={`trend-${trend.trend}`}>
                  <h4 className="font-semibold text-sm mb-1">{trend.trend}</h4>
                  <p className="text-sm text-muted-foreground mb-2">{trend.description}</p>
                  <div className="flex gap-2 flex-wrap">
                    {trend.relevantStocks.map((s) => (
                      <Badge key={s} variant="secondary" className="font-mono text-xs">{s}</Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
