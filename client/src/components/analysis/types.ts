import type { InvestorProfile } from "@shared/schema";

export interface NewsArticleRef {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  sentiment: "positive" | "negative" | "neutral";
  sentimentScore: number;
  relevance: string;
}

export interface ScenarioAnalysisData {
  bull: { price: number; thesis: string };
  base: { price: number; thesis: string };
  bear: { price: number; thesis: string };
}

export interface StockAnalysis {
  symbol: string;
  companyName: string;
  shares: number;
  purchasePrice: number;
  currentPrice: number;
  marketValue: number;
  costBasis: number;
  gain: number;
  gainPercent: number;
  portfolioWeight: number;
  purchaseDate: string | null;
  holdingPeriodDays: number;
  isLongTerm: boolean;
  taxRate: number;
  estimatedTaxOnSale: number;
  afterTaxGain: number;
  beta: number | null;
  forwardPE: number | null;
  priceToSales: number | null;
  epsGrowth: number | null;
  revenueGrowth: number | null;
  annualizedVolatility: number | null;
  recommendation: "buy" | "hold" | "trim" | "sell";
  confidence: number;
  confidenceDrivers: string[];
  summary: string;
  keyPoints: string[];
  risks: string[];
  opportunities: string[];
  taxConsiderations: string;
  scenarioAnalysis: ScenarioAnalysisData;
  newsArticles: NewsArticleRef[];
}

export interface PortfolioInsights {
  overallStrategy: string;
  concentrationRisk: string;
  sectorExposure: string;
  riskAssessment: string;
  benchmarkAnalysis: string;
  taxStrategy: string;
  topPerformers: string[];
  underperformers: string[];
  actionItems: string[];
}

export interface GlobalNewsItem {
  title: string;
  source: string;
  publishedAt: string;
  url: string;
}

export interface PortfolioAnalysisResponse {
  generatedAt: string;
  portfolio: {
    totalValue: number;
    totalCostBasis: number;
    totalGain: number;
    totalGainPercent: number;
    positionCount: number;
  };
  investorProfile: InvestorProfile;
  benchmark: {
    spyReturn: number;
    portfolioAlpha: number;
  };
  riskMetrics: {
    portfolioBeta: number;
    avgCorrelation: number;
    highCorrelationWarnings: string[];
    topCorrelations: Array<{ stock1: string; stock2: string; correlation: number }>;
  };
  globalNews?: GlobalNewsItem[];
  stockAnalyses: StockAnalysis[];
  portfolioInsights: PortfolioInsights;
}

export interface HoldingInsight {
  symbol: string;
  insiderTake: string;
  catalysts: string[];
  insiderSentiment: "bullish" | "cautious" | "bearish";
  oneLineVerdict: string;
}

export interface StockRecommendation {
  symbol: string;
  companyName: string;
  currentPrice: number;
  whyBuy: string;
  catalysts: string[];
  risks: string[];
  category: string;
  conviction: "high" | "medium";
}

export interface TrendItem {
  trend: string;
  description: string;
  relevantStocks: string[];
}

export interface TechInsightsResponse {
  generatedAt: string;
  insiderVerdict: string;
  holdingInsights: HoldingInsight[];
  stockRecommendations: StockRecommendation[];
  trendWatchlist: TrendItem[];
}

export const recommendationConfig: Record<string, { label: string; className: string; textClass: string }> = {
  buy: { label: "Buy", className: "bg-success text-success-foreground", textClass: "text-success" },
  hold: { label: "Hold", className: "bg-warning text-warning-foreground", textClass: "text-warning-foreground" },
  trim: { label: "Trim", className: "bg-orange-500 text-white", textClass: "text-orange-500" },
  sell: { label: "Sell", className: "bg-destructive text-destructive-foreground", textClass: "text-destructive" },
};

export function formatCurrency(num: number): string {
  return num.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function formatPercent(num: number): string {
  const sign = num > 0 ? "+" : "";
  return `${sign}${num.toFixed(2)}%`;
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

export function formatTimestamp(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  });
}
