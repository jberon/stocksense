import { useQuery } from "@tanstack/react-query";
import { History, TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { AnalysisHistoryEntry } from "@shared/schema";

interface AnalysisHistoryProps {
  symbol: string;
}

const recommendationColors: Record<string, string> = {
  buy: "bg-success text-success-foreground",
  hold: "bg-warning text-warning-foreground",
  trim: "bg-orange-500 text-white",
  sell: "bg-destructive text-destructive-foreground",
};

const recommendationLabels: Record<string, string> = {
  buy: "Buy",
  hold: "Hold",
  trim: "Trim",
  sell: "Sell",
};

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function HistoryEntry({ entry, isLatest }: { entry: AnalysisHistoryEntry; isLatest: boolean }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`border rounded-md p-3 space-y-2 ${isLatest ? "border-primary/30" : ""}`}
      data-testid={`analysis-history-entry-${entry.id}`}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Badge className={recommendationColors[entry.recommendation] || ""}>
            {recommendationLabels[entry.recommendation] || entry.recommendation}
          </Badge>
          <span className="text-xs text-muted-foreground font-mono">
            {Math.round(entry.confidence * 100)}% confidence
          </span>
          {isLatest && <Badge variant="outline">Latest</Badge>}
        </div>
        <span className="text-xs text-muted-foreground">{formatDate(entry.createdAt)}</span>
      </div>

      {entry.priceAtAnalysis !== null && (
        <p className="text-sm text-muted-foreground">
          Price at analysis: <span className="font-mono">${typeof entry.priceAtAnalysis === 'number' ? entry.priceAtAnalysis.toFixed(2) : 'N/A'}</span>
          {entry.targetPrice !== null && (
            <span> | Target: <span className="font-mono">${typeof entry.targetPrice === 'number' ? entry.targetPrice.toFixed(2) : 'N/A'}</span></span>
          )}
        </p>
      )}

      <p className="text-sm line-clamp-2">{entry.summary}</p>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => setExpanded(!expanded)}
        className="w-full"
        data-testid={`button-expand-history-${entry.id}`}
      >
        {expanded ? (
          <>
            <ChevronUp className="h-3 w-3 mr-1" />
            Less
          </>
        ) : (
          <>
            <ChevronDown className="h-3 w-3 mr-1" />
            More
          </>
        )}
      </Button>

      {expanded && (
        <div className="space-y-3 pt-2 border-t">
          {entry.keyPoints.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Key Points</p>
              <ul className="text-sm space-y-1">
                {entry.keyPoints.map((point, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <Minus className="h-3 w-3 mt-1 shrink-0 text-muted-foreground" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {entry.risks.length > 0 && (
            <div>
              <p className="text-xs font-medium text-destructive mb-1">Risks</p>
              <ul className="text-sm space-y-1">
                {entry.risks.map((risk, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <TrendingDown className="h-3 w-3 mt-1 shrink-0 text-destructive" />
                    <span>{risk}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {entry.opportunities.length > 0 && (
            <div>
              <p className="text-xs font-medium text-success mb-1">Opportunities</p>
              <ul className="text-sm space-y-1">
                {entry.opportunities.map((opp, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <TrendingUp className="h-3 w-3 mt-1 shrink-0 text-success" />
                    <span>{opp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {entry.analystSentiment && (
            <div className="flex items-center gap-3 text-xs">
              <span className="text-muted-foreground">Sentiment:</span>
              <span className="text-success">{entry.analystSentiment.bullish}% Bullish</span>
              <span className="text-muted-foreground">{entry.analystSentiment.neutral}% Neutral</span>
              <span className="text-destructive">{entry.analystSentiment.bearish}% Bearish</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function AnalysisHistory({ symbol }: AnalysisHistoryProps) {
  const { data: history = [], isLoading } = useQuery<AnalysisHistoryEntry[]>({
    queryKey: ["/api/analysis/history", symbol],
    enabled: !!symbol,
  });

  if (isLoading) {
    return (
      <Card data-testid="analysis-history-card">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-base">Analysis History</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (history.length === 0) {
    return null;
  }

  return (
    <Card data-testid="analysis-history-card">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-base">Analysis History</CardTitle>
          <Badge variant="secondary">{history.length}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {history.map((entry, i) => (
            <HistoryEntry key={entry.id} entry={entry} isLatest={i === 0} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
