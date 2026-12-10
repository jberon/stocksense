import { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  ExternalLink,
  Zap,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Newspaper,
  Calculator,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { StockAnalysis, NewsArticleRef } from "./types";
import { recommendationConfig, formatCurrency, formatPercent, formatDate } from "./types";
import { ScenarioBar } from "./ScenarioAnalysis";

function SentimentDot({ sentiment }: { sentiment: "positive" | "negative" | "neutral" }) {
  const colors = { positive: "bg-success", negative: "bg-destructive", neutral: "bg-muted-foreground/40" };
  return <span className={`w-2 h-2 rounded-full inline-block ${colors[sentiment]}`} />;
}

function NewsArticleCard({ article }: { article: NewsArticleRef }) {
  return (
    <a href={article.url} target="_blank" rel="noopener noreferrer" className="block p-3 rounded-lg bg-muted/30 transition-colors hover:bg-muted/50" data-testid={`link-news-${article.title.slice(0, 20).replace(/\s/g, "-")}`}>
      <div className="flex items-start gap-2 mb-1">
        <SentimentDot sentiment={article.sentiment} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium line-clamp-2 break-words">{article.title}</p>
          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
            <span>{article.source}</span>
            <span>{formatDate(article.publishedAt)}</span>
          </div>
        </div>
        <ExternalLink className="h-3 w-3 text-muted-foreground flex-shrink-0 mt-1" />
      </div>
      {article.relevance && (
        <p className="text-xs text-muted-foreground mt-2 pl-4 border-l-2 border-primary/30 italic">{article.relevance}</p>
      )}
    </a>
  );
}

export function StockAnalysisCard({ analysis, index }: { analysis: StockAnalysis; index: number }) {
  const [expanded, setExpanded] = useState(index < 3);
  const recConfig = recommendationConfig[analysis.recommendation] || recommendationConfig.hold;
  const isPositive = analysis.gain > 0;

  return (
    <Card data-testid={`stock-analysis-${analysis.symbol}`}>
      <CardHeader className="cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg">{analysis.symbol}</span>
              <span className="text-sm text-muted-foreground">{analysis.companyName}</span>
            </div>
            <Badge className={recConfig.className} data-testid={`badge-rec-${analysis.symbol}`}>{recConfig.label}</Badge>
            <Badge variant="secondary" className="font-mono text-xs">{Math.round(analysis.confidence * 100)}% conf</Badge>
            <Badge variant="secondary" className={`text-xs ${analysis.isLongTerm ? "bg-success/10 text-success" : "bg-warning/10 text-warning-foreground"}`}>
              <Clock className="h-3 w-3 mr-1" />
              {analysis.isLongTerm ? "Long-term" : "Short-term"}
            </Badge>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-mono font-semibold text-sm sm:text-base">{formatCurrency(analysis.marketValue)}</p>
              <div className={`flex items-center justify-end gap-1 text-sm ${isPositive ? "text-success" : "text-destructive"}`}>
                {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                <span className="font-mono">{formatPercent(analysis.gainPercent)}</span>
              </div>
            </div>
            <Button variant="ghost" size="icon" data-testid={`button-expand-${analysis.symbol}`}>
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-5 pt-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 p-4 bg-muted/50 rounded-lg">
            <div>
              <p className="text-xs text-muted-foreground">Current Price</p>
              <p className="font-mono font-semibold">{formatCurrency(analysis.currentPrice)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Avg Cost</p>
              <p className="font-mono font-semibold">{formatCurrency(analysis.purchasePrice)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Shares</p>
              <p className="font-mono font-semibold">{analysis.shares}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Weight</p>
              <p className="font-mono font-semibold">{analysis.portfolioWeight.toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Fwd P/E</p>
              <p className="font-mono font-semibold">{analysis.forwardPE ? analysis.forwardPE.toFixed(1) : "N/A"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Beta</p>
              <p className="font-mono font-semibold">{analysis.beta ? analysis.beta.toFixed(2) : "N/A"}</p>
            </div>
          </div>

          {analysis.taxConsiderations && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/30">
              <Calculator className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-medium mb-1">Tax Impact</p>
                <p className="text-xs text-muted-foreground">{analysis.taxConsiderations}</p>
                <div className="flex items-center gap-2 sm:gap-4 flex-wrap mt-2 text-xs">
                  <span className="text-muted-foreground">Est. tax on sale: <span className="font-mono font-medium text-foreground">{formatCurrency(analysis.estimatedTaxOnSale)}</span></span>
                  <span className="text-muted-foreground">After-tax gain: <span className={`font-mono font-medium ${analysis.afterTaxGain > 0 ? "text-success" : "text-destructive"}`}>{formatCurrency(analysis.afterTaxGain)}</span></span>
                </div>
              </div>
            </div>
          )}

          {analysis.confidenceDrivers && analysis.confidenceDrivers.length > 0 && (
            <div className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Confidence drivers: </span>
              {analysis.confidenceDrivers.join(" | ")}
            </div>
          )}

          <div className="p-4 bg-muted/30 rounded-lg">
            <p className="text-sm leading-relaxed">{analysis.summary}</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
                <TrendingUp className="h-4 w-4 text-success" /> Opportunities
              </h4>
              <ul className="space-y-2">
                {(analysis.opportunities || []).map((item, i) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-success mt-0.5 flex-shrink-0"><CheckCircle2 className="h-3.5 w-3.5" /></span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-destructive" /> Risks
              </h4>
              <ul className="space-y-2">
                {(analysis.risks || []).map((item, i) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-destructive mt-0.5 flex-shrink-0"><XCircle className="h-3.5 w-3.5" /></span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Key Points</h4>
            <ul className="space-y-2">
              {(analysis.keyPoints || []).map((point, i) => (
                <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                  <span className="text-primary mt-0.5 flex-shrink-0"><Zap className="h-3.5 w-3.5" /></span>
                  {point}
                </li>
              ))}
            </ul>
          </div>

          {analysis.scenarioAnalysis && (
            <ScenarioBar scenario={analysis.scenarioAnalysis} currentPrice={analysis.currentPrice} />
          )}

          {(analysis.newsArticles || []).length > 0 && (
            <div>
              <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
                <Newspaper className="h-4 w-4 text-muted-foreground" />
                Referenced News
                <Badge variant="secondary" className="font-normal text-xs">{analysis.newsArticles.length}</Badge>
              </h4>
              <div className="space-y-2">
                {analysis.newsArticles.map((article, i) => (
                  <NewsArticleCard key={i} article={article} />
                ))}
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

export function RecommendationSummaryBar({ analyses }: { analyses: StockAnalysis[] }) {
  const counts = { buy: 0, hold: 0, trim: 0, sell: 0 };
  analyses.forEach((a) => {
    if (a.recommendation in counts) counts[a.recommendation as keyof typeof counts]++;
  });
  const total = analyses.length;

  return (
    <Card data-testid="recommendation-summary">
      <CardContent className="p-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-wrap">
          <span className="text-sm font-medium text-muted-foreground">Recommendations:</span>
          <div className="flex h-3 rounded-full overflow-hidden flex-1 min-w-[200px] gap-0.5 w-full sm:w-auto">
            {counts.buy > 0 && <div className="bg-success rounded-full" style={{ width: `${(counts.buy / total) * 100}%` }} />}
            {counts.hold > 0 && <div className="bg-warning rounded-full" style={{ width: `${(counts.hold / total) * 100}%` }} />}
            {counts.trim > 0 && <div className="bg-orange-500 rounded-full" style={{ width: `${(counts.trim / total) * 100}%` }} />}
            {counts.sell > 0 && <div className="bg-destructive rounded-full" style={{ width: `${(counts.sell / total) * 100}%` }} />}
          </div>
          <div className="flex items-center gap-3 flex-wrap text-xs w-full sm:w-auto">
            {counts.buy > 0 && <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-success inline-block" />{counts.buy} Buy</span>}
            {counts.hold > 0 && <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-warning inline-block" />{counts.hold} Hold</span>}
            {counts.trim > 0 && <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" />{counts.trim} Trim</span>}
            {counts.sell > 0 && <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-destructive inline-block" />{counts.sell} Sell</span>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
