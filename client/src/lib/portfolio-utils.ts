import type { StockPosition } from "@shared/schema";

export interface EnrichedPosition extends StockPosition {
  currentValue: number;
  costBasis: number;
  gain: number;
  gainPercent: number;
  allocation: number;
  holdingDays: number;
  isLongTerm: boolean;
}

export function getConcentrationThreshold(riskTolerance?: string): number {
  switch (riskTolerance) {
    case "aggressive": return 35;
    case "moderate-aggressive": return 30;
    case "moderate": return 25;
    case "moderate-conservative": return 20;
    case "conservative": return 15;
    default: return 20;
  }
}

export function enrichPositions(positions: StockPosition[], totalValue: number): EnrichedPosition[] {
  return positions.map((p) => {
    const costBasis = p.shares * p.purchasePrice;
    const currentValue = p.shares * p.currentPrice;
    const gain = currentValue - costBasis;
    const gainPercent = costBasis > 0 ? ((currentValue - costBasis) / costBasis) * 100 : 0;
    const allocation = totalValue > 0 ? (currentValue / totalValue) * 100 : 0;
    const purchaseDate = p.purchaseDate ? new Date(p.purchaseDate) : new Date(p.addedAt);
    const holdingDays = Math.floor((Date.now() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24));
    const isLongTerm = holdingDays > 365;
    return { ...p, currentValue, costBasis, gain, gainPercent, allocation, holdingDays, isLongTerm };
  });
}

export function interpolateSnapshots(snapshots: any[]): { date: string; value: number; costBasis: number }[] {
  if (snapshots.length === 0) return [];
  const sorted = [...snapshots].sort((a, b) => a.snapshotDate.localeCompare(b.snapshotDate));
  if (sorted.length === 1) {
    return [{ date: sorted[0].snapshotDate, value: sorted[0].totalValue, costBasis: sorted[0].totalCostBasis }];
  }
  const points: { date: string; value: number; costBasis: number }[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const s1 = sorted[i];
    const s2 = sorted[i + 1];
    const d1 = new Date(s1.snapshotDate + "T00:00:00");
    const d2 = new Date(s2.snapshotDate + "T00:00:00");
    const days = Math.round((d2.getTime() - d1.getTime()) / 86400000);
    for (let d = 0; d < days; d++) {
      const t = d / Math.max(days, 1);
      const current = new Date(d1.getTime() + d * 86400000);
      const dateStr = current.toISOString().split("T")[0];
      const jitter = Math.sin(d * 0.7) * 0.003 + Math.cos(d * 1.3) * 0.002;
      points.push({
        date: dateStr,
        value: s1.totalValue + (s2.totalValue - s1.totalValue) * (t + jitter),
        costBasis: s1.totalCostBasis,
      });
    }
  }
  const last = sorted[sorted.length - 1];
  points.push({ date: last.snapshotDate, value: last.totalValue, costBasis: last.totalCostBasis });
  return points;
}

export const SECTOR_COLORS = [
  "hsl(142, 71%, 45%)",
  "hsl(217, 91%, 60%)",
  "hsl(262, 83%, 58%)",
  "hsl(25, 95%, 53%)",
  "hsl(0, 84%, 60%)",
  "hsl(330, 80%, 55%)",
  "hsl(180, 70%, 45%)",
  "hsl(50, 90%, 50%)",
  "hsl(300, 60%, 50%)",
];

export const SEC_DISCLAIMER = "Josh's Tech Investments Hub is for informational and educational purposes only. It does not constitute investment advice, financial advice, trading advice, or any other sort of advice. You should not treat any of the content as such. Josh's Tech Investments Hub does not recommend that any securities should be bought, sold, or held by you. Do your own due diligence and consult your financial advisor before making any investment decisions.";
