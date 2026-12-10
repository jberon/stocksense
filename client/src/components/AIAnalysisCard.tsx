import { Sparkles, TrendingUp, TrendingDown, AlertTriangle, Target, Clock, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import type { AIAnalysis } from "@shared/schema";

interface AIAnalysisCardProps {
  analysis: AIAnalysis | null;
  isLoading?: boolean;
}

const recommendationConfig = {
  buy: {
    label: "Buy",
    className: "bg-success text-success-foreground",
    description: "Story is intact, price is right — add to your position",
  },
  hold: {
    label: "Hold",
    className: "bg-warning text-warning-foreground",
    description: "Story is intact but price is fair — keep watching",
  },
  trim: {
    label: "Trim",
    className: "bg-orange-500 text-white",
    description: "Story is weakening or position is too large — reduce exposure",
  },
  sell: {
    label: "Sell",
    className: "bg-destructive text-destructive-foreground",
    description: "Story is broken — time to move on",
  },
};

export function AIAnalysisCard({ analysis, isLoading }: AIAnalysisCardProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary animate-pulse" />
            <CardTitle>AI Analysis</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-12 w-32" />
            <Skeleton className="h-6 w-48" />
          </div>
          <Skeleton className="h-20 w-full" />
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!analysis) {
    return null;
  }

  const recConfig = recommendationConfig[analysis.recommendation];
  const bullishPercent = analysis.analystSentiment.bullish;
  const bearishPercent = analysis.analystSentiment.bearish;
  const neutralPercent = analysis.analystSentiment.neutral;

  return (
    <Card data-testid="ai-analysis-card">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <CardTitle>AI Analysis & Recommendation</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Badge className={`text-lg px-4 py-2 ${recConfig.className}`} data-testid="recommendation-badge">
            {recConfig.label}
          </Badge>
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">{recConfig.description}</p>
            <div className="flex items-center gap-2 sm:gap-4 mt-1 flex-wrap">
              <div className="flex items-center gap-1 text-sm">
                <span className="text-muted-foreground">Confidence:</span>
                <span className="font-semibold">{Math.round(analysis.confidence * 100)}%</span>
              </div>
              {analysis.targetPrice && (
                <div className="flex items-center gap-1 text-sm">
                  <Target className="h-3 w-3 text-muted-foreground" />
                  <span className="text-muted-foreground">Target:</span>
                  <span className="font-semibold font-mono">${typeof analysis.targetPrice === 'number' ? analysis.targetPrice.toFixed(2) : String(analysis.targetPrice)}</span>
                </div>
              )}
              <div className="flex items-center gap-1 text-sm">
                <Clock className="h-3 w-3 text-muted-foreground" />
                <span className="text-muted-foreground">{analysis.timeHorizon}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-muted/50 rounded-lg">
          <p className="text-sm leading-relaxed">{analysis.summary}</p>
        </div>

        <div className="space-y-4">
          <div>
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              Analyst Sentiment
            </h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs w-16 text-success">Bullish</span>
                <Progress value={bullishPercent} className="flex-1 h-2" />
                <span className="text-xs w-10 text-right">{bullishPercent}%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs w-16 text-muted-foreground">Neutral</span>
                <Progress value={neutralPercent} className="flex-1 h-2 [&>div]:bg-muted-foreground" />
                <span className="text-xs w-10 text-right">{neutralPercent}%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs w-16 text-destructive">Bearish</span>
                <Progress value={bearishPercent} className="flex-1 h-2 [&>div]:bg-destructive" />
                <span className="text-xs w-10 text-right">{bearishPercent}%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <TrendingUp className="h-4 w-4 text-success" />
              Opportunities
            </h4>
            <ul className="space-y-2">
              {analysis.opportunities.map((item, i) => (
                <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                  <span className="text-success mt-1">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              Risks
            </h4>
            <ul className="space-y-2">
              {analysis.risks.map((item, i) => (
                <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-sm mb-3">Key Points</h4>
          <ul className="space-y-2">
            {analysis.keyPoints.map((point, i) => (
              <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                <span className="text-primary mt-1">→</span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        {analysis.prominentInvestors.length > 0 && (
          <div>
            <h4 className="font-semibold text-sm mb-3">What Notable Investors Are Saying</h4>
            <div className="space-y-3">
              {analysis.prominentInvestors.map((investor, i) => (
                <div key={i} className="p-3 rounded-lg border border-border">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">{investor.name}</span>
                    {investor.firm && (
                      <span className="text-xs text-muted-foreground">({investor.firm})</span>
                    )}
                    <Badge
                      variant="secondary"
                      className={`text-xs ${
                        investor.stance === "bullish"
                          ? "bg-success/15 text-success"
                          : investor.stance === "bearish"
                          ? "bg-destructive/15 text-destructive"
                          : ""
                      }`}
                    >
                      {investor.stance}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground italic">"{investor.comment}"</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
