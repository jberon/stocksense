import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Sparkles, TrendingUp, RefreshCw, Loader2, Scale, BarChart3, ArrowLeft, Wallet, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AccountMenu } from "@/components/AccountMenu";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { StockSearch } from "@/components/StockSearch";
import { StockQuoteCard } from "@/components/StockQuoteCard";
import { NewsSection } from "@/components/NewsSection";
import { AIAnalysisCard } from "@/components/AIAnalysisCard";
import { PriceChart, type TimeRange, type EnrichedPricePoint } from "@/components/PriceChart";
import { EarningsCard } from "@/components/EarningsCard";
import { DividendCard } from "@/components/DividendCard";
import { PeerComparison } from "@/components/PeerComparison";
import { Watchlist } from "@/components/Watchlist";
import { PriceAlerts } from "@/components/PriceAlerts";
import { AnalysisHistory } from "@/components/AnalysisHistory";
import { InsiderTradingCard } from "@/components/InsiderTradingCard";
import { EarningsSurprisesCard } from "@/components/EarningsSurprisesCard";
import type { StockQuote, NewsArticle, AIAnalysis } from "@shared/schema";

const QUOTE_REFRESH_INTERVAL = 30000;

export default function Home() {
  const { toast } = useToast();

  useEffect(() => {
    document.title = "Stock Research | Josh's Tech Investments Hub";
  }, []);

  const [selectedStock, setSelectedStock] = useState<{ symbol: string; name: string } | null>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const symbol = params.get("symbol");
      const name = params.get("name");
      if (symbol) return { symbol, name: name || symbol };
    }
    return null;
  });
  const [timeRange, setTimeRange] = useState<TimeRange>("1M");

  const { data: quote, isLoading: quoteLoading, refetch: refetchQuote } = useQuery<StockQuote>({
    queryKey: ["/api/stocks/quote", selectedStock?.symbol],
    enabled: !!selectedStock,
    refetchInterval: QUOTE_REFRESH_INTERVAL,
  });

  const { data: news, isLoading: newsLoading } = useQuery<NewsArticle[]>({
    queryKey: ["/api/stocks/news", selectedStock?.symbol],
    enabled: !!selectedStock,
  });

  const { data: priceHistory, isLoading: priceLoading, refetch: refetchHistory } = useQuery<EnrichedPricePoint[]>({
    queryKey: [`/api/stocks/history/${selectedStock?.symbol}?range=${timeRange}&indicators=true`],
    enabled: !!selectedStock,
  });

  const analysisMutation = useMutation({
    mutationFn: async (symbol: string) => {
      const response = await apiRequest("POST", "/api/stocks/analyze", { symbol });
      return response.json();
    },
    onSuccess: () => {
      if (selectedStock) {
        queryClient.invalidateQueries({ queryKey: ["/api/analysis/history", selectedStock.symbol] });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "Could not generate AI analysis",
        variant: "destructive",
      });
    },
  });

  const initialAnalysisRef = useRef(false);
  useEffect(() => {
    if (selectedStock && !initialAnalysisRef.current) {
      initialAnalysisRef.current = true;
      analysisMutation.mutate(selectedStock.symbol);
    }
  }, [selectedStock]);

  const handleSelectStock = async (symbol: string, name: string) => {
    setSelectedStock({ symbol, name });
    setTimeRange("1M");
    queryClient.invalidateQueries({ queryKey: ["/api/stocks/quote", symbol] });
    queryClient.invalidateQueries({ queryKey: ["/api/stocks/news", symbol] });
    analysisMutation.mutate(symbol);
  };

  const handleRefresh = () => {
    if (selectedStock) {
      refetchQuote();
      refetchHistory();
      queryClient.invalidateQueries({ queryKey: ["/api/stocks/news", selectedStock.symbol] });
      analysisMutation.mutate(selectedStock.symbol);
    }
  };

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon" data-testid="button-back-dashboard">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground" data-testid="logo-icon">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight" data-testid="text-app-title">Stock Research</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">Search & Analyze Individual Stocks</p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/compare">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="button-compare">
                <Scale className="h-4 w-4 mr-1" />
                Compare
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" data-testid="button-compare-mobile">
                <Scale className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="button-analysis">
                <BarChart3 className="h-4 w-4 mr-1" />
                AI Analysis
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" data-testid="button-analysis-mobile">
                <BarChart3 className="h-4 w-4" />
              </Button>
            </Link>
            {selectedStock && (
              <>
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={handleRefresh} disabled={analysisMutation.isPending} data-testid="button-refresh">
                  <RefreshCw className={`h-4 w-4 mr-1 ${analysisMutation.isPending ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
                <Button variant="ghost" size="icon" className="sm:hidden" onClick={handleRefresh} disabled={analysisMutation.isPending} data-testid="button-refresh-mobile">
                  <RefreshCw className={`h-4 w-4 ${analysisMutation.isPending ? "animate-spin" : ""}`} />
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
        <section className="mb-8">
          <div className="text-center mb-8">
            <Badge variant="secondary" className="mb-4" data-testid="badge-ai-powered">
              <Sparkles className="h-3 w-3 mr-1" />
              AI-Powered Analysis
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold mb-3" data-testid="text-hero-title">
              Research any stock
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto" data-testid="text-hero-description">
              Enter a ticker symbol or company name to get AI-powered insights, real-time market data,
              news sentiment analysis, and actionable recommendations.
            </p>
          </div>
          <div className="flex justify-center">
            <StockSearch onSelectStock={handleSelectStock} />
          </div>
        </section>

        {!selectedStock && (
          <section className="mb-8">
            <Watchlist onSelectStock={handleSelectStock} selectedStock={selectedStock} />
          </section>
        )}

        {selectedStock && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 flex-wrap" data-testid="selected-stock-header">
              <Badge variant="outline" className="text-lg px-4 py-1" data-testid="badge-selected-symbol">
                {selectedStock.symbol}
              </Badge>
              <span className="text-muted-foreground" data-testid="text-selected-name">{selectedStock.name}</span>
              {analysisMutation.isPending && (
                <Badge variant="secondary" data-testid="badge-analyzing">
                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  Analyzing...
                </Badge>
              )}
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <ErrorBoundary level="section">
                  <StockQuoteCard quote={quote || null} isLoading={quoteLoading} />
                </ErrorBoundary>
                <ErrorBoundary level="section">
                  <PriceChart
                    data={priceHistory || []}
                    isLoading={priceLoading}
                    symbol={selectedStock.symbol}
                    timeRange={timeRange}
                    onTimeRangeChange={setTimeRange}
                  />
                </ErrorBoundary>
                <ErrorBoundary level="section">
                  <AIAnalysisCard
                    analysis={analysisMutation.data as AIAnalysis | null}
                    isLoading={analysisMutation.isPending}
                  />
                </ErrorBoundary>
                <ErrorBoundary level="section">
                  <AnalysisHistory symbol={selectedStock.symbol} />
                </ErrorBoundary>
                <ErrorBoundary level="section">
                  <PeerComparison symbol={selectedStock.symbol} currentQuote={quote || null} />
                </ErrorBoundary>
              </div>
              <div className="space-y-6">
                <Watchlist onSelectStock={handleSelectStock} selectedStock={selectedStock} />
                <ErrorBoundary level="section">
                  <PriceAlerts
                    selectedStock={quote ? { symbol: quote.symbol, name: quote.companyName, currentPrice: quote.currentPrice } : null}
                  />
                </ErrorBoundary>
                <ErrorBoundary level="section">
                  <EarningsCard symbol={selectedStock.symbol} />
                </ErrorBoundary>
                <ErrorBoundary level="section">
                  <EarningsSurprisesCard symbol={selectedStock.symbol} />
                </ErrorBoundary>
                <ErrorBoundary level="section">
                  <DividendCard symbol={selectedStock.symbol} />
                </ErrorBoundary>
                <ErrorBoundary level="section">
                  <InsiderTradingCard symbol={selectedStock.symbol} />
                </ErrorBoundary>
                <ErrorBoundary level="section">
                  <NewsSection articles={news || []} isLoading={newsLoading} />
                </ErrorBoundary>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-border py-6 mt-12 safe-bottom">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p data-testid="text-disclaimer">
            Josh's Tech Investments Hub provides information for educational purposes only.
            This is not financial advice. Always do your own research before making investment decisions.
          </p>
        </div>
      </footer>
    </div>
  );
}

