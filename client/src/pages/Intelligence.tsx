import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Activity,
  TrendingUp,
  TrendingDown,
  ArrowLeft,
  Shield,
  AlertTriangle,
  Globe,
  Calendar,
  Target,
  Zap,
  RefreshCw,
  BarChart3,
  Briefcase,
  Search,
  Wallet,
  Scale,
  ChevronRight,
  ExternalLink,
  Flame,
  Snowflake,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AccountMenu } from "@/components/AccountMenu";

interface MarketBriefing {
  sentiment: "bullish" | "bearish" | "neutral" | "cautious";
  sentimentScore: number;
  headline: string;
  summary: string;
  fearGreedIndex: number;
  fearGreedLabel: string;
  fedOutlook: {
    currentRate: string;
    direction: string;
    nextMeeting: string;
    summary: string;
  };
  geopoliticalRisks: Array<{
    title: string;
    severity: "high" | "medium" | "low";
    impact: string;
    region: string;
  }>;
  keyRisks: string[];
  opportunities: string[];
  catalysts: Array<{
    date: string;
    event: string;
    impact: string;
  }>;
  expertConsensus: string;
  sectorOutlook: string;
  generatedAt: string;
}

interface IntelligenceData {
  briefing: MarketBriefing;
  indices: Array<{ name: string; symbol: string; price: number; change: number; changePercent: number }>;
  sectors: Array<{ name: string; symbol: string; price: number; change: number; changePercent: number }>;
  movers: {
    gainers: Array<{ symbol: string; name: string; price: number; change: number; changePercent: number }>;
    losers: Array<{ symbol: string; name: string; price: number; change: number; changePercent: number }>;
  };
  news: Array<{ title: string; source: string; url: string; publishedAt: string; category: string }>;
  timestamp: string;
}

function getSentimentColor(sentiment: string) {
  switch (sentiment) {
    case "bullish": return { bg: "from-emerald-500/20 to-green-600/10", text: "text-emerald-400", badge: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" };
    case "bearish": return { bg: "from-red-500/20 to-rose-600/10", text: "text-red-400", badge: "bg-red-500/20 text-red-400 border-red-500/30" };
    case "cautious": return { bg: "from-amber-500/20 to-yellow-600/10", text: "text-amber-400", badge: "bg-amber-500/20 text-amber-400 border-amber-500/30" };
    default: return { bg: "from-blue-500/20 to-indigo-600/10", text: "text-blue-400", badge: "bg-blue-500/20 text-blue-400 border-blue-500/30" };
  }
}

function getSeverityColor(severity: string) {
  switch (severity) {
    case "high": return "bg-red-500/15 text-red-500 border-red-500/30";
    case "medium": return "bg-amber-500/15 text-amber-500 border-amber-500/30";
    case "low": return "bg-green-500/15 text-green-500 border-green-500/30";
    default: return "bg-muted text-muted-foreground";
  }
}

function FearGreedGauge({ value, label }: { value: number; label: string }) {
  const clampedValue = Math.max(0, Math.min(100, value));
  const angle = (clampedValue / 100) * 180 - 90;

  const getGaugeColor = (val: number) => {
    if (val <= 20) return "#ef4444";
    if (val <= 40) return "#f97316";
    if (val <= 60) return "#eab308";
    if (val <= 80) return "#84cc16";
    return "#22c55e";
  };

  const color = getGaugeColor(clampedValue);

  return (
    <div className="flex flex-col items-center" data-testid="gauge-fear-greed">
      <svg viewBox="0 0 200 120" className="w-full max-w-[240px]">
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="25%" stopColor="#f97316" />
            <stop offset="50%" stopColor="#eab308" />
            <stop offset="75%" stopColor="#84cc16" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>
        </defs>
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="url(#gaugeGradient)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${(clampedValue / 100) * 251.2} 251.2`}
        />
        <line
          x1="100"
          y1="100"
          x2={100 + 55 * Math.cos((angle * Math.PI) / 180)}
          y2={100 - 55 * Math.sin((angle * Math.PI) / 180)}
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="100" cy="100" r="6" fill={color} />
        <text x="100" y="82" textAnchor="middle" fill={color} fontSize="28" fontWeight="bold">
          {clampedValue}
        </text>
      </svg>
      <span className="text-sm font-semibold mt-1" style={{ color }} data-testid="text-fear-greed-label">
        {label}
      </span>
      <div className="flex justify-between w-full max-w-[240px] mt-1 px-2">
        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
          <Snowflake className="h-3 w-3" /> Fear
        </span>
        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
          Greed <Flame className="h-3 w-3" />
        </span>
      </div>
    </div>
  );
}

function IndexStrip({ indices }: { indices: IntelligenceData["indices"] }) {
  if (!indices || indices.length === 0) return null;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" data-testid="strip-indices">
      {indices.map((index) => (
        <div
          key={index.symbol}
          className="rounded-xl border bg-card p-4 flex flex-col gap-1"
          data-testid={`index-card-${index.symbol}`}
        >
          <span className="text-xs text-muted-foreground font-medium">{index.name}</span>
          <span className="text-lg font-bold tabular-nums">{index.price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          <div className={`flex items-center gap-1 text-sm font-semibold ${index.changePercent >= 0 ? "text-emerald-500" : "text-red-500"}`}>
            {index.changePercent >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            <span className="tabular-nums">
              {index.changePercent >= 0 ? "+" : ""}{index.changePercent?.toFixed(2)}%
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function SectorHeatmap({ sectors }: { sectors: IntelligenceData["sectors"] }) {
  if (!sectors || sectors.length === 0) return null;

  const getHeatColor = (pct: number) => {
    if (pct >= 2) return "bg-emerald-500/30 text-emerald-300 border-emerald-500/20";
    if (pct >= 1) return "bg-emerald-500/20 text-emerald-400 border-emerald-500/15";
    if (pct >= 0.25) return "bg-emerald-500/10 text-emerald-500 border-emerald-500/10";
    if (pct >= -0.25) return "bg-muted/50 text-muted-foreground border-border/50";
    if (pct >= -1) return "bg-red-500/10 text-red-500 border-red-500/10";
    if (pct >= -2) return "bg-red-500/20 text-red-400 border-red-500/15";
    return "bg-red-500/30 text-red-300 border-red-500/20";
  };

  return (
    <Card data-testid="card-sector-heatmap">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          Sector Performance
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {sectors.map((sector) => (
            <div
              key={sector.symbol}
              className={`rounded-lg border p-3 text-center ${getHeatColor(sector.changePercent)}`}
              data-testid={`sector-${sector.symbol}`}
            >
              <div className="text-xs font-medium truncate mb-1 opacity-80">{sector.name}</div>
              <div className="text-sm font-bold tabular-nums">
                {sector.changePercent >= 0 ? "+" : ""}{sector.changePercent?.toFixed(2)}%
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function MoversCard({ movers }: { movers: IntelligenceData["movers"] }) {
  if (!movers) return null;
  return (
    <Card data-testid="card-movers">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Zap className="h-4 w-4 text-primary" />
          Market Movers
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-xs font-semibold text-emerald-500 uppercase tracking-wider mb-2 flex items-center gap-1">
              <TrendingUp className="h-3 w-3" /> Top Gainers
            </h4>
            <div className="space-y-2">
              {(movers.gainers || []).slice(0, 5).map((g) => (
                <div key={g.symbol} className="flex items-center justify-between rounded-lg bg-emerald-500/5 border border-emerald-500/10 px-3 py-2" data-testid={`mover-gainer-${g.symbol}`}>
                  <div>
                    <span className="font-semibold text-sm">{g.symbol}</span>
                    <span className="text-xs text-muted-foreground ml-2 hidden sm:inline">{g.name}</span>
                  </div>
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 tabular-nums">
                    +{g.changePercent?.toFixed(2)}%
                  </Badge>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-2 flex items-center gap-1">
              <TrendingDown className="h-3 w-3" /> Top Losers
            </h4>
            <div className="space-y-2">
              {(movers.losers || []).slice(0, 5).map((l) => (
                <div key={l.symbol} className="flex items-center justify-between rounded-lg bg-red-500/5 border border-red-500/10 px-3 py-2" data-testid={`mover-loser-${l.symbol}`}>
                  <div>
                    <span className="font-semibold text-sm">{l.symbol}</span>
                    <span className="text-xs text-muted-foreground ml-2 hidden sm:inline">{l.name}</span>
                  </div>
                  <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20 tabular-nums">
                    {l.changePercent?.toFixed(2)}%
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function NewsFeed({ news }: { news: IntelligenceData["news"] }) {
  if (!news || news.length === 0) return null;
  return (
    <Card data-testid="card-news-feed">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Globe className="h-4 w-4 text-primary" />
          Latest Headlines
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {news.slice(0, 10).map((article, i) => {
            const timeAgo = getTimeAgo(article.publishedAt);
            return (
              <a
                key={i}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-3 rounded-lg p-3 -mx-1"
                data-testid={`news-article-${i}`}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-snug line-clamp-2">
                    {article.title}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-xs text-muted-foreground">{article.source}</span>
                    <span className="text-xs text-muted-foreground/50">·</span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {timeAgo}
                    </span>
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 text-muted-foreground/30 flex-shrink-0 mt-0.5" />
              </a>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function getTimeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMin = Math.floor((now - then) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d ago`;
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border p-6 space-y-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

export default function IntelligencePage() {
  const { data, isLoading, dataUpdatedAt } = useQuery<IntelligenceData>({
    queryKey: ["/api/intelligence"],
    refetchInterval: 5 * 60 * 1000,
    staleTime: 2 * 60 * 1000,
  });

  useEffect(() => {
    document.title = "Market Intelligence | Josh's Tech Investments Hub";
  }, []);

  const briefing = data?.briefing;
  const sentimentColors = getSentimentColor(briefing?.sentiment || "neutral");
  const lastUpdated = dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : "";

  return (
    <div className="min-h-screen bg-background" data-testid="page-intelligence">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Activity className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h1 className="font-bold text-lg leading-tight" data-testid="text-page-title">Market Intelligence</h1>
                <p className="text-xs text-muted-foreground">AI-powered market analysis</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {lastUpdated && (
              <span className="text-xs text-muted-foreground hidden sm:flex items-center gap-1" data-testid="text-last-updated">
                <RefreshCw className="h-3 w-3" />
                {lastUpdated}
              </span>
            )}
            <Link href="/dashboard">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-dashboard">
                <Briefcase className="h-4 w-4 mr-1" />
                Dashboard
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Dashboard" data-testid="link-dashboard-mobile">
                <Briefcase className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/research">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-research">
                <Search className="h-4 w-4 mr-1" />
                Research
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Research" data-testid="link-research-mobile">
                <Search className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/budget">
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Budget" data-testid="link-budget-mobile">
                <Wallet className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-budget">
                <Wallet className="h-4 w-4 mr-1" />
                Budget
              </Button>
            </Link>
            <ThemeToggle />
            <AccountMenu />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {isLoading ? (
          <LoadingSkeleton />
        ) : data ? (
          <>
            <div className={`rounded-2xl border bg-gradient-to-br ${sentimentColors.bg} p-6 relative overflow-hidden`} data-testid="card-hero">
              <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-primary/5 -translate-y-1/2 translate-x-1/2 blur-3xl" />
              <div className="relative z-10">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className={sentimentColors.badge} data-testid="badge-sentiment">
                        {briefing?.sentiment === "bullish" && <TrendingUp className="h-3 w-3 mr-1" />}
                        {briefing?.sentiment === "bearish" && <TrendingDown className="h-3 w-3 mr-1" />}
                        {briefing?.sentiment === "cautious" && <AlertTriangle className="h-3 w-3 mr-1" />}
                        {briefing?.sentiment === "neutral" && <Activity className="h-3 w-3 mr-1" />}
                        {briefing?.sentiment?.toUpperCase()}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Updated {briefing?.generatedAt ? getTimeAgo(briefing.generatedAt) : "recently"}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold leading-tight" data-testid="text-headline">
                      {briefing?.headline}
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl" data-testid="text-summary">
                      {briefing?.summary}
                    </p>
                  </div>
                  <div className="flex-shrink-0 w-full lg:w-auto lg:min-w-[220px]">
                    <FearGreedGauge
                      value={briefing?.fearGreedIndex ?? 50}
                      label={briefing?.fearGreedLabel ?? "Neutral"}
                    />
                  </div>
                </div>
              </div>
            </div>

            <IndexStrip indices={data.indices} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card data-testid="card-fed-outlook">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Target className="h-4 w-4 text-primary" />
                    Fed & Interest Rates
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg bg-muted/50 p-3">
                      <span className="text-xs text-muted-foreground block">Current Rate</span>
                      <span className="text-lg font-bold" data-testid="text-fed-rate">{briefing?.fedOutlook?.currentRate}</span>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3">
                      <span className="text-xs text-muted-foreground block">Direction</span>
                      <span className="text-lg font-bold capitalize" data-testid="text-fed-direction">{briefing?.fedOutlook?.direction}</span>
                    </div>
                  </div>
                  <div className="rounded-lg bg-muted/30 p-3">
                    <span className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                      <Calendar className="h-3 w-3" />
                      Next FOMC Meeting
                    </span>
                    <span className="text-sm font-semibold" data-testid="text-fed-meeting">{briefing?.fedOutlook?.nextMeeting}</span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-fed-summary">
                    {briefing?.fedOutlook?.summary}
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="card-geopolitical">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    Geopolitical Risks
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {briefing?.geopoliticalRisks && briefing.geopoliticalRisks.length > 0 ? (
                    <div className="space-y-3">
                      {briefing.geopoliticalRisks.map((risk, i) => (
                        <div key={i} className="rounded-lg border p-3 space-y-1.5" data-testid={`risk-geo-${i}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold">{risk.title}</span>
                            <Badge variant="outline" className={`text-[10px] uppercase ${getSeverityColor(risk.severity)}`}>
                              {risk.severity}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{risk.impact}</p>
                          <span className="text-[10px] text-muted-foreground/60 flex items-center gap-1">
                            <Globe className="h-2.5 w-2.5" />
                            {risk.region}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No major geopolitical risks identified.</p>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card data-testid="card-risks">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    Key Risks
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {briefing?.keyRisks?.map((risk, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm" data-testid={`risk-item-${i}`}>
                        <ChevronRight className="h-4 w-4 text-red-500/60 flex-shrink-0 mt-0.5" />
                        <span className="text-muted-foreground">{risk}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-opportunities">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Zap className="h-4 w-4 text-emerald-500" />
                    Opportunities
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {briefing?.opportunities?.map((opp, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm" data-testid={`opportunity-item-${i}`}>
                        <ChevronRight className="h-4 w-4 text-emerald-500/60 flex-shrink-0 mt-0.5" />
                        <span className="text-muted-foreground">{opp}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {briefing?.catalysts && briefing.catalysts.length > 0 && (
              <Card data-testid="card-catalysts">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    Upcoming Catalysts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="relative">
                    <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-border" />
                    <div className="space-y-4">
                      {briefing.catalysts.map((catalyst, i) => (
                        <div key={i} className="flex items-start gap-4 relative" data-testid={`catalyst-${i}`}>
                          <div className="h-6 w-6 rounded-full bg-primary/10 border-2 border-primary/30 flex items-center justify-center flex-shrink-0 z-10">
                            <div className="h-2 w-2 rounded-full bg-primary" />
                          </div>
                          <div className="flex-1 pb-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-medium text-primary">{catalyst.date}</span>
                            </div>
                            <p className="text-sm font-medium mt-0.5">{catalyst.event}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{catalyst.impact}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card data-testid="card-expert-consensus">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Scale className="h-4 w-4 text-primary" />
                    Expert Consensus
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-expert-consensus">
                    {briefing?.expertConsensus}
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="card-sector-outlook">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    Sector Outlook
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-sector-outlook">
                    {briefing?.sectorOutlook}
                  </p>
                </CardContent>
              </Card>
            </div>

            <SectorHeatmap sectors={data.sectors} />
            <MoversCard movers={data.movers} />
            <NewsFeed news={data.news} />
          </>
        ) : (
          <div className="text-center py-16">
            <Activity className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h2 className="text-lg font-semibold mb-2">Unable to load market intelligence</h2>
            <p className="text-sm text-muted-foreground">Please try refreshing the page.</p>
          </div>
        )}
      </main>
    </div>
  );
}
