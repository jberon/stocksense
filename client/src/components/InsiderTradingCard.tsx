import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface InsiderTransaction {
  name: string;
  share: number;
  change: number;
  transactionDate: string;
  transactionCode: string;
  transactionPrice: number;
}

const codeLabels: Record<string, string> = {
  P: "Purchase", S: "Sale", A: "Grant", M: "Exercise", F: "Tax", G: "Gift",
};

export function InsiderTradingCard({ symbol }: { symbol: string }) {
  const { data: transactions = [], isLoading } = useQuery<InsiderTransaction[]>({
    queryKey: ["/api/stocks/insider", symbol],
  });

  if (isLoading) {
    return (
      <Card data-testid="card-insider-trading">
        <CardHeader><CardTitle className="text-base">Insider Trading</CardTitle></CardHeader>
        <CardContent><Skeleton className="h-32 w-full" /></CardContent>
      </Card>
    );
  }

  if (transactions.length === 0) {
    return (
      <Card data-testid="card-insider-trading">
        <CardHeader><CardTitle className="text-base">Insider Trading</CardTitle></CardHeader>
        <CardContent><p className="text-sm text-muted-foreground text-center py-4">No recent insider transactions</p></CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="card-insider-trading">
      <CardHeader><CardTitle className="text-base">Insider Trading</CardTitle></CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {transactions.slice(0, 10).map((t, i) => (
            <div key={`${t.name}-${t.transactionDate}-${i}`} className="flex items-center justify-between gap-2 py-1.5 border-b border-border last:border-0" data-testid={`insider-row-${i}`}>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.transactionDate}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant={t.transactionCode === "P" ? "default" : "secondary"} className="text-xs">
                  {t.transactionCode === "P" ? <ArrowUpRight className="h-3 w-3 mr-1" /> : <ArrowDownRight className="h-3 w-3 mr-1" />}
                  {codeLabels[t.transactionCode] || t.transactionCode}
                </Badge>
                <span className="text-xs font-mono">{t.change > 0 ? "+" : ""}{t.change?.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
