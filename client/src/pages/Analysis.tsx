import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  ArrowLeft,
  Sparkles,
  Loader2,
  BarChart3,
  RefreshCw,
  TrendingUp,
  Search,
  PieChart,
  CheckCircle2,
  Download,
  Globe,
  ExternalLink,
  Wallet,
  Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AccountMenu } from "@/components/AccountMenu";
import { exportPortfolioAnalysisPDF } from "@/lib/pdfExport";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import type { StockPosition, InvestorProfile } from "@shared/schema";

import type {
  PortfolioAnalysisResponse,
  TechInsightsResponse,
  StockAnalysis,
  GlobalNewsItem,
} from "@/components/analysis/types";
import { formatRelativeTime } from "@/components/analysis/types";

import { InvestorProfileCard } from "@/components/analysis/InvestorProfileForm";
import { PortfolioSummaryHeader } from "@/components/analysis/PortfolioOverviewSection";
import { StockAnalysisCard, RecommendationSummaryBar } from "@/components/analysis/PositionAnalysisTable";
import { RiskMetricsCard } from "@/components/analysis/RiskMetricsSection";
import { BenchmarkComparison } from "@/components/analysis/BenchmarkComparison";
import { TaxAnalysisSection } from "@/components/analysis/TaxAnalysisSection";
import { ActionItemsSection } from "@/components/analysis/ActionItemsSection";
import { TechInsiderSection } from "@/components/analysis/TechInsiderSection";

const ANALYSIS_STEPS = [
  { label: "Fetching live stock quotes", duration: 3 },
  { label: "Gathering news and sentiment data", duration: 5 },
  { label: "Computing valuation metrics", duration: 4 },
  { label: "Calculating risk correlations", duration: 4 },
  { label: "Running AI portfolio analysis", duration: 12 },
  { label: "Compiling recommendations", duration: 2 },
];

function AnalysisProgressIndicator({ positionCount }: { positionCount: number }) {
  const [elapsed, setElapsed] = useState(0);
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  const totalEstimate = ANALYSIS_STEPS.reduce((s, step) => s + step.duration, 0);
  const adjustedEstimate = Math.ceil(totalEstimate * Math.max(1, positionCount / 5));

  let cumulativeTime = 0;
  const currentStepIndex = ANALYSIS_STEPS.findIndex((step) => {
    const adjustedDuration = Math.ceil(step.duration * Math.max(1, positionCount / 5));
    cumulativeTime += adjustedDuration;
    return elapsed < cumulativeTime;
  });
  const activeStep = currentStepIndex === -1 ? ANALYSIS_STEPS.length - 1 : currentStepIndex;
  const progress = Math.min((elapsed / adjustedEstimate) * 100, 95);

  return (
    <Card data-testid="analysis-progress" aria-live="polite" aria-busy="true">
      <CardContent className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
          <div>
            <p className="font-medium">Analyzing {positionCount} positions...</p>
            <p className="text-xs text-muted-foreground">
              Estimated ~{adjustedEstimate}s total
              {elapsed > 0 && ` · ${elapsed}s elapsed`}
            </p>
          </div>
        </div>
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="space-y-2">
          {ANALYSIS_STEPS.map((step, i) => (
            <div
              key={i}
              className={`flex items-center gap-2 text-sm transition-opacity ${
                i < activeStep ? "opacity-50" : i === activeStep ? "opacity-100" : "opacity-30"
              }`}
            >
              {i < activeStep ? (
                <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
              ) : i === activeStep ? (
                <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
              ) : (
                <div className="h-4 w-4 rounded-full border border-muted-foreground/30 shrink-0" />
              )}
              <span className={i === activeStep ? "font-medium" : ""}>{step.label}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function AnalysisLoadingSkeleton({ positionCount = 5 }: { positionCount?: number }) {
  return (
    <div className="space-y-6">
      <AnalysisProgressIndicator positionCount={positionCount} />
      {[...Array(Math.min(positionCount, 3))].map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-6 w-20" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-16 w-full" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {[...Array(4)].map((_, j) => (
                <div key={j}>
                  <Skeleton className="h-4 w-16 mb-1" />
                  <Skeleton className="h-5 w-20" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function Analysis() {
  const { toast } = useToast();

  useEffect(() => {
    document.title = "Portfolio Analysis | Josh's Tech Investments Hub";
  }, []);

  const { data: positions = [] } = useQuery<StockPosition[]>({
    queryKey: ["/api/portfolio"],
  });

  const { data: profileData } = useQuery<InvestorProfile>({
    queryKey: ["/api/investor-profile"],
  });

  const profileMutation = useMutation({
    mutationFn: async (profile: InvestorProfile) => {
      const response = await apiRequest("PUT", "/api/investor-profile", profile);
      return response.json() as Promise<InvestorProfile>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investor-profile"] });
      toast({ title: "Profile saved", description: "Your investor profile has been updated." });
    },
    onError: () => {
      toast({ title: "Failed to save profile", description: "Please try again", variant: "destructive" });
    },
  });

  const { data: cachedAnalysis, isLoading: isLoadingCached } = useQuery<PortfolioAnalysisResponse | null>({
    queryKey: ["/api/portfolio/analyze"],
    queryFn: async () => {
      const res = await fetch("/api/portfolio/analyze", { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to load cached analysis");
      return res.json();
    },
    enabled: positions.length > 0,
    retry: false,
  });

  const analysisMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/portfolio/analyze");
      return response.json() as Promise<PortfolioAnalysisResponse>;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["/api/portfolio/analyze"], data);
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "Could not generate portfolio analysis. Please try again.",
        variant: "destructive",
      });
    },
  });

  const techInsightsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/portfolio/tech-insights");
      return response.json() as Promise<TechInsightsResponse>;
    },
    onError: (error: Error) => {
      toast({
        title: "Tech Insights Failed",
        description: error.message || "Could not generate tech insider analysis. Please try again.",
        variant: "destructive",
      });
    },
  });

  const analysisData = analysisMutation.data || cachedAnalysis;
  const techInsightsData = techInsightsMutation.data;
  const currentProfile = profileData || {
    riskTolerance: "moderate" as const,
    investmentHorizon: "medium" as const,
    ageBracket: "29",
    taxBracket: "22" as const,
    goals: "growth" as const,
  };

  const sortedAnalyses: StockAnalysis[] = analysisData?.stockAnalyses
    ? [...analysisData.stockAnalyses]
        .map((a) => ({
          ...a,
          keyPoints: a.keyPoints || [],
          risks: a.risks || [],
          opportunities: a.opportunities || [],
          newsArticles: a.newsArticles || [],
          confidenceDrivers: a.confidenceDrivers || [],
        }))
        .sort((a, b) => b.marketValue - a.marketValue)
    : [];

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight" data-testid="text-page-title">Josh's Tech Investments Hub</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">Portfolio Analysis</p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/dashboard">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="button-dashboard">
                <TrendingUp className="h-4 w-4 mr-1" />
                Dashboard
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" data-testid="button-dashboard-mobile">
                <TrendingUp className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/research">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="button-research">
                <Search className="h-4 w-4 mr-1" />
                Research
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" data-testid="button-research-mobile">
                <Search className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              onClick={() => analysisMutation.mutate()}
              disabled={analysisMutation.isPending || positions.length === 0}
              data-testid="button-run-analysis"
            >
              {analysisMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  <span className="hidden sm:inline">Analyzing...</span>
                  <span className="sm:hidden">Wait...</span>
                </>
              ) : (
                <>
                  {analysisData ? <RefreshCw className="h-4 w-4 mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
                  <span className="hidden sm:inline">{analysisData ? "Re-analyze" : "Run Analysis"}</span>
                  <span className="sm:hidden">{analysisData ? "Refresh" : "Analyze"}</span>
                </>
              )}
            </Button>
            {analysisData && !analysisMutation.isPending && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => exportPortfolioAnalysisPDF(analysisData)}
                  className="hidden sm:inline-flex"
                  data-testid="button-export-pdf"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export PDF
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => exportPortfolioAnalysisPDF(analysisData)}
                  className="sm:hidden"
                  data-testid="button-export-pdf-mobile"
                >
                  <Download className="h-4 w-4" />
                </Button>
              </>
            )}
            <Link href="/budget">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-budget">
                <Wallet className="h-4 w-4 mr-1" />
                Budget
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Budget">
                <Wallet className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/intelligence">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-intelligence">
                <Activity className="h-4 w-4 mr-1" />
                Intel
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Market Intelligence" data-testid="link-intelligence-mobile">
                <Activity className="h-4 w-4" />
              </Button>
            </Link>
            <ThemeToggle />
            <AccountMenu />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {positions.length === 0 && !analysisMutation.isPending && (
          <div className="text-center py-16">
            <PieChart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Portfolio Positions</h2>
            <p className="text-muted-foreground mb-6">Add stocks to your portfolio on the home page, then come back to analyze them.</p>
            <Link href="/dashboard">
              <Button data-testid="button-go-home">
                <ArrowLeft className="h-4 w-4 mr-2" /> Go to Dashboard
              </Button>
            </Link>
          </div>
        )}

        {positions.length > 0 && !analysisData && !analysisMutation.isPending && !isLoadingCached && (
          <div className="space-y-6">
            <InvestorProfileCard profile={currentProfile} onSave={(p) => profileMutation.mutate(p)} isSaving={profileMutation.isPending} />
            <div className="text-center py-12">
              <Sparkles className="h-16 w-16 mx-auto text-primary mb-4" />
              <h2 className="text-xl font-semibold mb-2">Ready to Analyze Your Portfolio</h2>
              <p className="text-muted-foreground mb-2 max-w-lg mx-auto">
                AI will analyze your {positions.length} holdings with live market data, valuations, tax impact, risk correlations, benchmark comparison, and scenario analysis.
              </p>
              <p className="text-sm text-muted-foreground mb-2">Set your investor profile above for personalized recommendations.</p>
              <p className="text-sm text-muted-foreground mb-6">This typically takes 20-40 seconds.</p>
              <Button onClick={() => analysisMutation.mutate()} data-testid="button-start-analysis">
                <Sparkles className="h-4 w-4 mr-2" /> Run Portfolio Analysis
              </Button>
            </div>
          </div>
        )}

        {(analysisMutation.isPending || (isLoadingCached && !analysisData)) && <AnalysisLoadingSkeleton positionCount={positions.length} />}

        {analysisData && !analysisMutation.isPending && (
          <div className="space-y-6">
            <InvestorProfileCard
              profile={analysisData.investorProfile || currentProfile}
              onSave={(p) => profileMutation.mutate(p)}
              isSaving={profileMutation.isPending}
            />

            <PortfolioSummaryHeader
              portfolio={analysisData.portfolio}
              generatedAt={analysisData.generatedAt}
              benchmark={analysisData.benchmark || { spyReturn: 0, portfolioAlpha: 0 }}
            />

            <ErrorBoundary level="section">
              {analysisData.globalNews && analysisData.globalNews.length > 0 && (
                <Card data-testid="card-global-news-context">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Globe className="h-5 w-5 text-primary" />
                      <CardTitle className="text-base">Global News Context</CardTitle>
                      <Badge variant="secondary" className="text-xs">{analysisData.globalNews.length} stories</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Major events factored into the AI analysis and recommendations</p>
                  </CardHeader>
                  <CardContent>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {analysisData.globalNews.map((news) => (
                        <a
                          key={news.url || news.title}
                          href={news.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-start gap-2 p-2.5 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors group"
                          data-testid={`global-news-item`}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm leading-snug line-clamp-2">{news.title}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-muted-foreground">{news.source}</span>
                              <span className="text-xs text-muted-foreground">{formatRelativeTime(news.publishedAt)}</span>
                            </div>
                          </div>
                          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5" />
                        </a>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </ErrorBoundary>

            <ErrorBoundary level="section">
              <RecommendationSummaryBar analyses={sortedAnalyses} />
            </ErrorBoundary>

            <div className="grid lg:grid-cols-2 gap-6">
              <ErrorBoundary level="section">
                <RiskMetricsCard riskMetrics={analysisData.riskMetrics || { portfolioBeta: 1, avgCorrelation: 0, highCorrelationWarnings: [], topCorrelations: [] }} />
              </ErrorBoundary>
              <ErrorBoundary level="section">
                <TaxAnalysisSection sortedAnalyses={sortedAnalyses} />
              </ErrorBoundary>
            </div>

            <div className="space-y-6">
              <ErrorBoundary level="section">
                <BenchmarkComparison
                  insights={{
                    ...analysisData.portfolioInsights,
                    topPerformers: analysisData.portfolioInsights.topPerformers || [],
                    underperformers: analysisData.portfolioInsights.underperformers || [],
                    actionItems: analysisData.portfolioInsights.actionItems || [],
                  }}
                />
              </ErrorBoundary>
              <ErrorBoundary level="section">
                <ActionItemsSection
                  insights={{
                    ...analysisData.portfolioInsights,
                    topPerformers: analysisData.portfolioInsights.topPerformers || [],
                    underperformers: analysisData.portfolioInsights.underperformers || [],
                    actionItems: analysisData.portfolioInsights.actionItems || [],
                  }}
                />
              </ErrorBoundary>
            </div>

            <ErrorBoundary level="section">
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2" data-testid="text-individual-heading">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  Individual Stock Analysis
                  <Badge variant="secondary">{sortedAnalyses.length} stocks</Badge>
                </h3>
                <div className="space-y-4">
                  {sortedAnalyses.map((analysis, index) => (
                    <ErrorBoundary key={analysis.symbol} level="section">
                      <StockAnalysisCard analysis={analysis} index={index} />
                    </ErrorBoundary>
                  ))}
                </div>
              </div>
            </ErrorBoundary>

            <ErrorBoundary level="section">
              <TechInsiderSection
                data={techInsightsData}
                isLoading={techInsightsMutation.isPending}
                onGenerate={() => techInsightsMutation.mutate()}
                hasPortfolio={positions.length > 0}
              />
            </ErrorBoundary>
          </div>
        )}
      </main>

      <footer className="border-t border-border py-6 mt-12 safe-bottom">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p data-testid="text-disclaimer">
            Josh's Tech Investments Hub provides information for educational purposes only.
            This is not financial advice. Always consult a qualified financial advisor before making investment decisions.
            Past performance does not guarantee future results.
          </p>
        </div>
      </footer>
    </div>
  );
}
