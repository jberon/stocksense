import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { safeFixed } from "@/lib/format";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
  ReferenceLine,
} from "recharts";

interface EarningsSurprise {
  period: string;
  actual: number;
  estimate: number;
  surprise: number;
  surprisePercent: number;
}

export function EarningsSurprisesCard({ symbol }: { symbol: string }) {
  const { data: surprises = [], isLoading } = useQuery<EarningsSurprise[]>({
    queryKey: ["/api/stocks/earnings-surprises", symbol],
  });

  if (isLoading) {
    return (
      <Card data-testid="card-earnings-surprises">
        <CardHeader><CardTitle className="text-base">Earnings Surprises</CardTitle></CardHeader>
        <CardContent><Skeleton className="h-40 w-full" /></CardContent>
      </Card>
    );
  }

  if (surprises.length === 0) {
    return (
      <Card data-testid="card-earnings-surprises">
        <CardHeader><CardTitle className="text-base">Earnings Surprises</CardTitle></CardHeader>
        <CardContent><p className="text-sm text-muted-foreground text-center py-4">No earnings data available</p></CardContent>
      </Card>
    );
  }

  const chartData = [...surprises].reverse().slice(-8).map((s) => ({
    period: s.period,
    surprise: s.surprisePercent,
    actual: s.actual,
    estimate: s.estimate,
  }));

  return (
    <Card data-testid="card-earnings-surprises">
      <CardHeader><CardTitle className="text-base">Earnings Surprises</CardTitle></CardHeader>
      <CardContent>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="period" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => `${v}%`} width={40} />
              <RechartsTooltip
                contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                formatter={(value: number, name: string) => [
                  name === "surprise" ? `${safeFixed(value, 2)}%` : `$${safeFixed(value, 2)}`,
                  name === "surprise" ? "Surprise %" : name === "actual" ? "Actual EPS" : "Est. EPS",
                ]}
              />
              <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
              <Bar dataKey="surprise" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`${entry.period}-${index}`} fill={entry.surprise >= 0 ? "hsl(142, 71%, 45%)" : "hsl(0, 84%, 60%)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {surprises.slice(0, 2).map((s) => (
            <div key={s.period} className="text-center p-2 rounded-lg border border-border" data-testid={`surprise-detail-${s.period}`}>
              <p className="text-xs text-muted-foreground">{s.period}</p>
              <p className={`text-sm font-semibold ${s.surprisePercent >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                {s.surprisePercent >= 0 ? "+" : ""}{safeFixed(s.surprisePercent, 2)}%
              </p>
              <p className="text-xs text-muted-foreground">
                ${safeFixed(s.actual, 2)} vs ${safeFixed(s.estimate, 2)}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
