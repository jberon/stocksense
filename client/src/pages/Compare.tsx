import { useState, useEffect, useRef } from "react";
import { useQuery, useQueries } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowLeft, X, Scale, Briefcase, Loader2, AlertTriangle, Wallet, BarChart3, Search, TrendingUp, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AccountMenu } from "@/components/AccountMenu";
import { StockSearch } from "@/components/StockSearch";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import type { StockQuote, PricePoint } from "@shared/schema";

const COLORS = ["#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316", "#6366f1"];

interface CompareStock {
  symbol: string;
  name: string;
}

export default function Compare() {
  const [stocks, setStocks] = useState<CompareStock[]>([]);
  const hasInitialized = useRef(false);

  useEffect(() => {
    document.title = "Compare Stocks | Josh's Tech Investments Hub";
  }, []);

  const { data: portfolio, isLoading: portfolioLoading } = useQuery<any[]>({
    queryKey: ["/api/portfolio"],
  });

  useEffect(() => {
    if (portfolio && portfolio.length > 0 && !hasInitialized.current) {
      hasInitialized.current = true;
      const unique = portfolio.reduce((acc: CompareStock[], pos: any) => {
        if (!acc.find(s => s.symbol === pos.ticker)) {
          acc.push({ symbol: pos.ticker, name: pos.companyName || pos.ticker });
        }
        return acc;
      }, []);
      setStocks(unique);
    }
  }, [portfolio]);

  const handleAddStock = (symbol: string, name: string) => {
    if (stocks.find(s => s.symbol === symbol)) return;
    setStocks([...stocks, { symbol, name }]);
  };

  const handleRemoveStock = (symbol: string) => {
    setStocks(stocks.filter(s => s.symbol !== symbol));
  };

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight" data-testid="text-page-title">Stock Comparison</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                {stocks.length > 0 
                  ? `Comparing ${stocks.length} stock${stocks.length !== 1 ? "s" : ""}`
                  : "Compare your portfolio positions"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {stocks.length > 0 && (
              <Badge variant="secondary" className="gap-1.5">
                <Briefcase className="h-3 w-3" />
                {stocks.length} stocks
              </Badge>
            )}
            <Link href="/budget">
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Budget">
                <Wallet className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-budget">
                <Wallet className="h-4 w-4 mr-1" />
                Budget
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
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 mb-4">
            <StockSearch onSelectStock={handleAddStock} placeholder="Add another stock to compare..." />
            <div className="flex items-center gap-2 flex-wrap">
              {stocks.map((stock, index) => (
                <Badge 
                  key={stock.symbol} 
                  variant="outline" 
                  className="gap-2 py-1.5 px-3"
                  style={{ borderColor: COLORS[index % COLORS.length] }}
                  data-testid={`badge-compare-stock-${stock.symbol.toLowerCase()}`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  {stock.symbol}
                  <button 
                    onClick={() => handleRemoveStock(stock.symbol)}
                    className="hover:text-destructive"
                    data-testid={`button-remove-${stock.symbol.toLowerCase()}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
          {portfolioLoading && stocks.length === 0 && (
            <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground" data-testid="text-loading-state">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading portfolio positions...
            </div>
          )}
          {!portfolioLoading && stocks.length === 0 && (
            <p className="text-muted-foreground text-center py-12" data-testid="text-empty-state">
              No portfolio positions found. Search and add stocks above to start comparing.
            </p>
          )}
        </div>

        {stocks.length > 0 && (
          <div className="space-y-6">
            <ErrorBoundary level="section">
              <ComparisonChart stocks={stocks} />
            </ErrorBoundary>
            <ErrorBoundary level="section">
              <ComparisonTable stocks={stocks} />
            </ErrorBoundary>
          </div>
        )}
      </main>
    </div>
  );
}

const TIME_RANGES = [
  { value: "1M", label: "1M" },
  { value: "3M", label: "3M" },
  { value: "6M", label: "6M" },
  { value: "1Y", label: "1Y" },
  { value: "5Y", label: "5Y" },
];

function ComparisonChart({ stocks }: { stocks: CompareStock[] }) {
  const [timeRange, setTimeRange] = useState("3M");

  const historyQueries = useQueries({
    queries: stocks.map((stock) => ({
      queryKey: [`/api/stocks/history/${stock.symbol}?range=${timeRange}`],
      enabled: !!stock.symbol,
    })),
  });

  const isLoading = historyQueries.some(q => q.isLoading);
  const failedStocks = stocks.filter((_, i) => historyQueries[i]?.isError);
  const allData = historyQueries.map((q, i) => ({
    stock: stocks[i],
    data: q.data as PricePoint[] | undefined,
    color: COLORS[i % COLORS.length],
  }));

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap space-y-0">
          <CardTitle>Price Comparison</CardTitle>
          <div className="flex items-center gap-1 flex-wrap">
            {TIME_RANGES.map(r => (
              <Button key={r.value} size="sm" variant={timeRange === r.value ? "default" : "outline"} onClick={() => setTimeRange(r.value)} data-testid={`button-range-${r.value.toLowerCase()}`}>
                {r.label}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-80 w-full" />
        </CardContent>
      </Card>
    );
  }

  const normalizedData: Record<string, any>[] = [];
  const allDates = new Set<string>();
  
  allData.forEach(q => {
    q.data?.forEach(p => allDates.add(p.date));
  });

  const sortedDates = Array.from(allDates).sort();
  
  sortedDates.forEach(date => {
    const point: Record<string, any> = { date };
    allData.forEach(q => {
      const dataPoint = q.data?.find(p => p.date === date);
      const firstPrice = q.data?.[0]?.close || 1;
      if (dataPoint) {
        point[q.stock.symbol] = ((dataPoint.close - firstPrice) / firstPrice) * 100;
      }
    });
    normalizedData.push(point);
  });

  return (
    <Card data-testid="comparison-chart">
      <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap space-y-0">
        <CardTitle>Price Comparison (% Change)</CardTitle>
        <div className="flex items-center gap-1 flex-wrap">
          {TIME_RANGES.map(r => (
            <Button key={r.value} size="sm" variant={timeRange === r.value ? "default" : "outline"} onClick={() => setTimeRange(r.value)} data-testid={`button-range-${r.value.toLowerCase()}`}>
              {r.label}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {failedStocks.length > 0 && (
          <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400 mb-3" data-testid="chart-failed-warning">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
            <span>Failed to load data for: {failedStocks.map(s => s.symbol).join(", ")}</span>
          </div>
        )}
        <div className="h-60 sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={normalizedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v) => `${typeof v === 'number' ? v.toFixed(0) : '0'}%`}
                tickLine={false}
                axisLine={false}
                width={50}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                labelFormatter={(d) => new Date(d).toLocaleDateString()}
                formatter={(value: number, name: string) => [`${typeof value === 'number' ? value.toFixed(2) : '0.00'}%`, name]}
              />
              <Legend />
              {allData.map(q => (
                <Line
                  key={q.stock.symbol}
                  type="monotone"
                  dataKey={q.stock.symbol}
                  stroke={q.color}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function ComparisonTable({ stocks }: { stocks: CompareStock[] }) {
  const quoteQueries = useQueries({
    queries: stocks.map((stock, index) => ({
      queryKey: [`/api/stocks/quote/${stock.symbol}`],
      enabled: !!stock.symbol,
    })),
  });

  const isLoading = quoteQueries.some(q => q.isLoading);
  const failedQuotes = stocks.filter((_, i) => quoteQueries[i]?.isError);
  const allData = quoteQueries.map((q, i) => ({
    stock: stocks[i],
    data: q.data as StockQuote | undefined,
    color: COLORS[i % COLORS.length],
  }));

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Key Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    );
  }

  const metrics = [
    { label: "Price", key: "currentPrice", format: (v: number) => v != null && typeof v === 'number' ? `$${v.toFixed(2)}` : "N/A", mobile: true },
    { label: "Change", key: "change", format: (v: number) => v != null && typeof v === 'number' ? `${v >= 0 ? "+" : ""}${v.toFixed(2)}` : "N/A", mobile: true },
    { label: "Change %", key: "changePercent", format: (v: number) => v != null && typeof v === 'number' ? `${v >= 0 ? "+" : ""}${v.toFixed(2)}%` : "N/A", mobile: true },
    { label: "Volume", key: "volume", format: (v: number) => v?.toLocaleString() || "N/A", mobile: false },
    { label: "P/E Ratio", key: "peRatio", format: (v: number) => v != null && typeof v === 'number' ? v.toFixed(2) : "N/A", mobile: true },
    { label: "52W High", key: "week52High", format: (v: number) => v != null && typeof v === 'number' ? `$${v.toFixed(2)}` : "N/A", mobile: true },
    { label: "52W Low", key: "week52Low", format: (v: number) => v != null && typeof v === 'number' ? `$${v.toFixed(2)}` : "N/A", mobile: false },
  ];

  return (
    <Card data-testid="comparison-table">
      <CardHeader>
        <CardTitle>Key Metrics</CardTitle>
      </CardHeader>
      <CardContent>
        {failedQuotes.length > 0 && (
          <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400 mb-3" data-testid="table-failed-warning">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
            <span>Failed to load quotes for: {failedQuotes.map(s => s.symbol).join(", ")}</span>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 px-2 font-medium text-muted-foreground">Metric</th>
                {allData.map(q => (
                  <th key={q.stock.symbol} className="text-right py-2 px-2 font-medium">
                    <div className="flex items-center justify-end gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: q.color }} />
                      {q.stock.symbol}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.map(metric => (
                <tr key={metric.key} className={`border-b last:border-0 ${!metric.mobile ? 'hidden sm:table-row' : ''}`}>
                  <td className="py-2 px-2 text-muted-foreground">{metric.label}</td>
                  {allData.map(q => {
                    const value = q.data?.[metric.key as keyof StockQuote] as number | undefined;
                    const isChange = metric.key === "change" || metric.key === "changePercent";
                    return (
                      <td 
                        key={q.stock.symbol} 
                        className={`py-2 px-2 text-right font-mono ${
                          isChange && value !== undefined ? (value >= 0 ? "text-success" : "text-destructive") : ""
                        }`}
                      >
                        {metric.format(value as number)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
