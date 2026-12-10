import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LineChart, TrendingUp, Settings2 } from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

export type TimeRange = "1M" | "3M" | "6M" | "1Y" | "5Y" | "MAX";

export interface EnrichedPricePoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sma20?: number | null;
  sma50?: number | null;
  ema20?: number | null;
  rsi?: number | null;
}

interface PriceChartProps {
  data: EnrichedPricePoint[];
  isLoading?: boolean;
  symbol?: string;
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  showIndicators?: boolean;
}

const TIME_RANGES: { value: TimeRange; label: string }[] = [
  { value: "1M", label: "1M" },
  { value: "3M", label: "3M" },
  { value: "6M", label: "6M" },
  { value: "1Y", label: "1Y" },
  { value: "5Y", label: "5Y" },
  { value: "MAX", label: "Max" },
];

function formatPrice(value: number): string {
  return `$${value.toFixed(2)}`;
}

function formatDate(dateStr: string, range: TimeRange): string {
  const date = new Date(dateStr);
  if (range === "1M" || range === "3M") {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  if (range === "6M" || range === "1Y") {
    return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  }
  return date.toLocaleDateString("en-US", { year: "numeric" });
}

export function PriceChart({ 
  data, 
  isLoading, 
  symbol, 
  timeRange, 
  onTimeRangeChange,
  showIndicators = true,
}: PriceChartProps) {
  const [indicators, setIndicators] = useState({
    sma20: false,
    sma50: false,
    ema20: false,
    rsi: false,
  });

  const hasIndicatorData = data.length > 0 && data[0].sma20 !== undefined;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <LineChart className="h-5 w-5 text-primary" />
            <CardTitle>Price History</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (data.length === 0) {
    return (
      <Card data-testid="card-price-chart-empty">
        <CardHeader>
          <CardTitle className="text-base">Price Chart</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No price history available for this stock.</p>
        </CardContent>
      </Card>
    );
  }

  const chartData = data.map((point) => ({
    ...point,
    formattedDate: formatDate(point.date, timeRange),
  }));

  const minPrice = Math.min(...data.map((d) => d.low)) * 0.98;
  const maxPrice = Math.max(...data.map((d) => d.high)) * 1.02;

  const firstPrice = data[0]?.close || 0;
  const lastPrice = data[data.length - 1]?.close || 0;
  const priceChange = lastPrice - firstPrice;
  const priceChangePercent = firstPrice > 0 ? (priceChange / firstPrice) * 100 : 0;
  const isPositive = priceChange >= 0;

  const showAnyIndicator = hasIndicatorData && (indicators.sma20 || indicators.sma50 || indicators.ema20);
  const showRSI = hasIndicatorData && indicators.rsi;

  return (
    <Card data-testid="price-chart" role="figure" aria-label={`${symbol || "Stock"} price chart showing ${timeRange} of data. ${isPositive ? "Up" : "Down"} ${Math.abs(priceChangePercent).toFixed(1)}%`}>
      <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap space-y-0 pb-2">
        <div className="flex items-center gap-2">
          <LineChart className="h-5 w-5 text-primary" />
          <CardTitle>Price History</CardTitle>
          {symbol && <Badge variant="secondary">{symbol}</Badge>}
        </div>
        <div className={`flex items-center gap-2 ${isPositive ? "text-success" : "text-destructive"}`}>
          <TrendingUp className={`h-4 w-4 ${!isPositive && "rotate-180"}`} />
          <span className="font-mono font-medium">
            {isPositive ? "+" : ""}{priceChange.toFixed(2)} ({isPositive ? "+" : ""}{priceChangePercent.toFixed(2)}%)
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
          <div className="flex gap-1 flex-wrap" data-testid="time-range-selector">
            {TIME_RANGES.map(({ value, label }) => (
              <Button
                key={value}
                variant={timeRange === value ? "default" : "outline"}
                size="sm"
                onClick={() => onTimeRangeChange(value)}
                data-testid={`time-range-${value.toLowerCase()}`}
              >
                {label}
              </Button>
            ))}
          </div>
          
          {showIndicators && hasIndicatorData && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" data-testid="indicators-toggle">
                  <Settings2 className="h-4 w-4 mr-2" />
                  Indicators
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Technical Indicators</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={indicators.sma20}
                  onCheckedChange={(checked) => setIndicators(prev => ({ ...prev, sma20: checked }))}
                  data-testid="indicator-sma20"
                >
                  SMA 20 (Simple Moving Avg)
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={indicators.sma50}
                  onCheckedChange={(checked) => setIndicators(prev => ({ ...prev, sma50: checked }))}
                  data-testid="indicator-sma50"
                >
                  SMA 50
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={indicators.ema20}
                  onCheckedChange={(checked) => setIndicators(prev => ({ ...prev, ema20: checked }))}
                  data-testid="indicator-ema20"
                >
                  EMA 20 (Exponential Moving Avg)
                </DropdownMenuCheckboxItem>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={indicators.rsi}
                  onCheckedChange={(checked) => setIndicators(prev => ({ ...prev, rsi: checked }))}
                  data-testid="indicator-rsi"
                >
                  RSI (Relative Strength Index)
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className={showRSI ? "h-60 sm:h-72" : "h-56 sm:h-64"}>
          <ResponsiveContainer width="100%" height={showRSI ? "75%" : "100%"}>
            <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="formattedDate"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
                dy={10}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={[minPrice, maxPrice]}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={formatPrice}
                tickLine={false}
                axisLine={false}
                dx={-10}
                width={65}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
                formatter={(value: number, name: string) => {
                  if (value === null) return ["-", name];
                  return [formatPrice(value), name];
                }}
                labelFormatter={(label) => label}
              />
              {showAnyIndicator && <Legend />}
              <Area
                type="monotone"
                dataKey="close"
                name="Price"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="url(#priceGradient)"
                dot={false}
                activeDot={{ r: 4, fill: "hsl(var(--primary))" }}
              />
              {indicators.sma20 && (
                <Line
                  type="monotone"
                  dataKey="sma20"
                  name="SMA 20"
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  dot={false}
                  connectNulls
                />
              )}
              {indicators.sma50 && (
                <Line
                  type="monotone"
                  dataKey="sma50"
                  name="SMA 50"
                  stroke="#ef4444"
                  strokeWidth={1.5}
                  dot={false}
                  connectNulls
                />
              )}
              {indicators.ema20 && (
                <Line
                  type="monotone"
                  dataKey="ema20"
                  name="EMA 20"
                  stroke="#22c55e"
                  strokeWidth={1.5}
                  dot={false}
                  connectNulls
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
          
          {showRSI && (
            <ResponsiveContainer width="100%" height="25%">
              <ComposedChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="formattedDate" hide />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={false}
                  dx={-5}
                  width={65}
                  ticks={[30, 70]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value: number) => value !== null ? [value.toFixed(2), "RSI"] : ["-", "RSI"]}
                />
                <Line
                  type="monotone"
                  dataKey="rsi"
                  name="RSI"
                  stroke="#8b5cf6"
                  strokeWidth={1.5}
                  dot={false}
                  connectNulls
                />
                {/* Overbought/Oversold reference lines */}
                <Line
                  type="monotone"
                  dataKey={() => 70}
                  stroke="#ef4444"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                  dot={false}
                  legendType="none"
                />
                <Line
                  type="monotone"
                  dataKey={() => 30}
                  stroke="#22c55e"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                  dot={false}
                  legendType="none"
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
        
        {showRSI && (
          <div className="flex items-center justify-center gap-4 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="w-3 h-0.5 bg-red-500 inline-block"></span>
              Overbought (70)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-0.5 bg-green-500 inline-block"></span>
              Oversold (30)
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
