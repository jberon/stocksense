import { useQuery } from "@tanstack/react-query";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { interpolateSnapshots } from "@/lib/portfolio-utils";
import type { StockPosition } from "@shared/schema";

export function PortfolioPerformanceChart() {
  const { data: snapshots = [] } = useQuery<any[]>({
    queryKey: ["/api/portfolio/snapshots"],
  });

  const { data: positions = [] } = useQuery<StockPosition[]>({
    queryKey: ["/api/portfolio"],
  });

  const currentValue = positions.reduce((s, p) => s + p.shares * p.currentPrice, 0);
  const currentCostBasis = positions.reduce((s, p) => s + p.shares * p.purchasePrice, 0);

  const allSnapshots = [...snapshots];
  const today = new Date().toISOString().split("T")[0];
  const hasToday = allSnapshots.some((s) => s.snapshotDate === today);
  if (!hasToday && currentValue > 0) {
    allSnapshots.push({ snapshotDate: today, totalValue: currentValue, totalCostBasis: currentCostBasis });
  }

  if (allSnapshots.length < 1 || currentValue === 0) {
    return (
      <Card data-testid="card-performance-chart">
        <CardHeader>
          <CardTitle className="text-base">Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-6">
            Run an AI analysis to start tracking performance over time
          </p>
        </CardContent>
      </Card>
    );
  }

  const chartData = interpolateSnapshots(allSnapshots);

  return (
    <Card data-testid="card-performance-chart">
      <CardHeader>
        <CardTitle className="text-base">Performance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(d) => new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                width={50}
              />
              <RechartsTooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                formatter={(value: number, name: string) => [
                  formatCurrency(value),
                  name === "value" ? "Portfolio Value" : "Cost Basis",
                ]}
                labelFormatter={(label) => new Date(label + "T00:00:00").toLocaleDateString()}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="hsl(142, 71%, 45%)"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="costBasis"
                stroke="hsl(var(--muted-foreground))"
                strokeWidth={1}
                strokeDasharray="4 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
