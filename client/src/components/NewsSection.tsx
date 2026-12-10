import { ExternalLink, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { NewsArticle } from "@shared/schema";

interface NewsSectionProps {
  articles: NewsArticle[];
  isLoading?: boolean;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function SentimentBadge({ sentiment, articleId }: { sentiment: "positive" | "negative" | "neutral"; articleId: string }) {
  const config = {
    positive: {
      className: "bg-success/15 text-success border-success/30",
      icon: TrendingUp,
      label: "Bullish",
    },
    negative: {
      className: "bg-destructive/15 text-destructive border-destructive/30",
      icon: TrendingDown,
      label: "Bearish",
    },
    neutral: {
      className: "bg-muted text-muted-foreground",
      icon: Minus,
      label: "Neutral",
    },
  };

  const { className, icon: Icon, label } = config[sentiment];

  return (
    <Badge variant="secondary" className={className} data-testid={`badge-sentiment-${articleId}`}>
      <Icon className="h-3 w-3 mr-1" />
      {label}
    </Badge>
  );
}

function NewsArticleItem({ article }: { article: NewsArticle }) {
  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block p-4 rounded-lg bg-muted/30 transition-colors hover:bg-muted/50"
      data-testid={`link-news-article-${article.id}`}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap mb-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium" data-testid={`text-source-${article.id}`}>{article.source}</span>
          <span>·</span>
          <span data-testid={`text-date-${article.id}`}>{formatDate(article.publishedAt)}</span>
        </div>
        <SentimentBadge sentiment={article.sentiment} articleId={article.id} />
      </div>
      <h4 className="font-semibold mb-2 line-clamp-2 break-words" data-testid={`text-title-${article.id}`}>{article.title}</h4>
      <p className="text-sm text-muted-foreground line-clamp-2 break-words" data-testid={`text-summary-${article.id}`}>{article.summary}</p>
      <div className="flex items-center gap-1 mt-3 text-xs text-primary">
        Read more <ExternalLink className="h-3 w-3" />
      </div>
    </a>
  );
}

function SentimentGauge({ articles }: { articles: NewsArticle[] }) {
  const positive = articles.filter(a => a.sentiment === "positive").length;
  const negative = articles.filter(a => a.sentiment === "negative").length;
  const neutral = articles.filter(a => a.sentiment === "neutral").length;
  const total = articles.length;
  if (total === 0) return null;

  const avgScore = articles.reduce((sum, a) => sum + (a.sentimentScore || 0), 0) / total;
  const label = avgScore > 0.2 ? "Bullish" : avgScore < -0.2 ? "Bearish" : "Mixed";
  const labelColor = avgScore > 0.2 ? "text-success" : avgScore < -0.2 ? "text-destructive" : "text-muted-foreground";

  return (
    <div className="p-3 rounded-lg bg-muted/30 mb-3" data-testid="sentiment-gauge">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
        <span className="text-xs font-medium text-muted-foreground">Overall Sentiment</span>
        <span className={`text-sm font-semibold ${labelColor}`} data-testid="text-sentiment-label">{label}</span>
      </div>
      <div className="flex h-2 rounded-full overflow-hidden gap-0.5">
        {positive > 0 && (
          <div className="bg-success rounded-full" style={{ width: `${(positive / total) * 100}%` }} />
        )}
        {neutral > 0 && (
          <div className="bg-muted-foreground/30 rounded-full" style={{ width: `${(neutral / total) * 100}%` }} />
        )}
        {negative > 0 && (
          <div className="bg-destructive rounded-full" style={{ width: `${(negative / total) * 100}%` }} />
        )}
      </div>
      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-success inline-block" />
          {positive} Bullish
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-muted-foreground/30 inline-block" />
          {neutral} Neutral
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-destructive inline-block" />
          {negative} Bearish
        </span>
      </div>
    </div>
  );
}

export function NewsSection({ articles, isLoading }: NewsSectionProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent News</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="p-4 rounded-lg border">
              <div className="flex items-center gap-2 mb-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-5 w-full mb-2" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (articles.length === 0) {
    return null;
  }

  return (
    <Card data-testid="news-section" className="overflow-hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Recent News
          <Badge variant="secondary" className="font-normal">{articles.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <SentimentGauge articles={articles} />
        <div className="space-y-3">
          {articles.map((article) => (
            <NewsArticleItem key={article.id} article={article} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
