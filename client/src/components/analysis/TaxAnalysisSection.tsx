import { DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { StockAnalysis } from "./types";
import { formatCurrency } from "./types";

export function TaxAnalysisSection({ sortedAnalyses }: { sortedAnalyses: StockAnalysis[] }) {
  return (
    <Card data-testid="tax-overview">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary" />
          <CardTitle className="text-base">Tax Overview</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sortedAnalyses.slice(0, 5).map((a) => (
            <div key={a.symbol} className="flex items-center justify-between gap-2 text-sm flex-wrap">
              <div className="flex items-center gap-2">
                <span className="font-mono font-medium">{a.symbol}</span>
                <Badge variant="secondary" className={`text-xs ${a.isLongTerm ? "bg-success/10 text-success" : "bg-warning/10 text-warning-foreground"}`}>
                  {a.isLongTerm ? "LT" : "ST"}
                </Badge>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 text-xs flex-wrap">
                <span className="text-muted-foreground">Tax: <span className="font-mono">{formatCurrency(a.estimatedTaxOnSale)}</span></span>
                <span className={`font-mono ${a.afterTaxGain > 0 ? "text-success" : "text-destructive"}`}>
                  {formatCurrency(a.afterTaxGain)}
                </span>
              </div>
            </div>
          ))}
          {sortedAnalyses.length > 5 && (
            <p className="text-xs text-muted-foreground text-center">+{sortedAnalyses.length - 5} more in individual cards below</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
