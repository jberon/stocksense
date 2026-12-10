import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip as RechartsTooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { SECTOR_COLORS, type EnrichedPosition } from "@/lib/portfolio-utils";

interface AllocationChartProps {
  positions: EnrichedPosition[];
}

export function AllocationChart({ positions }: AllocationChartProps) {
  const data = positions
    .sort((a, b) => b.currentValue - a.currentValue)
    .map((p, i) => ({
      name: p.ticker,
      value: p.currentValue,
      color: SECTOR_COLORS[i % SECTOR_COLORS.length],
      percent: p.allocation,
    }));

  return (
    <Card data-testid="card-allocation">
      <CardHeader>
        <CardTitle className="text-base">Allocation</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} stroke="none" />
                ))}
              </Pie>
              <RechartsTooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                formatter={(value: number, name: string) => [formatCurrency(value), name]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="space-y-2 mt-2">
          {data.map((d) => (
            <div key={d.name} className="flex items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                <span className="font-medium">{d.name}</span>
              </div>
              <span className="font-mono text-muted-foreground">{d.percent.toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
