import { Plus, Trash2, Scissors, AlertTriangle, Pencil, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatPercent } from "@/lib/format";
import type { EnrichedPosition } from "@/lib/portfolio-utils";

interface PositionsTableProps {
  positions: EnrichedPosition[];
  onRemove: (p: EnrichedPosition) => void;
  onEdit: (p: EnrichedPosition) => void;
  onAddOpen: () => void;
  onCsvOpen: () => void;
  concentrationThreshold?: number;
}

export function PositionsTable({
  positions,
  onRemove,
  onEdit,
  onAddOpen,
  onCsvOpen,
  concentrationThreshold = 20,
}: PositionsTableProps) {
  return (
    <Card data-testid="card-positions-table">
      <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap space-y-0">
        <CardTitle className="text-base">All Positions</CardTitle>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={onCsvOpen} className="hidden sm:inline-flex" data-testid="button-import-csv">
            <Upload className="h-4 w-4 mr-1" />
            Import CSV
          </Button>
          <Button size="icon" variant="outline" onClick={onCsvOpen} className="sm:hidden" data-testid="button-import-csv-mobile">
            <Upload className="h-4 w-4" />
          </Button>
          <Button size="sm" onClick={onAddOpen} className="hidden sm:inline-flex" data-testid="button-add-position">
            <Plus className="h-4 w-4 mr-1" />
            Add Position
          </Button>
          <Button size="icon" onClick={onAddOpen} className="sm:hidden" data-testid="button-add-position-mobile">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="positions-table">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 px-2 font-medium text-muted-foreground">Stock</th>
                <th className="text-right py-2 px-2 font-medium text-muted-foreground hidden sm:table-cell">Shares</th>
                <th className="text-right py-2 px-2 font-medium text-muted-foreground hidden md:table-cell">Avg Cost</th>
                <th className="text-right py-2 px-2 font-medium text-muted-foreground hidden sm:table-cell">Current</th>
                <th className="text-right py-2 px-2 font-medium text-muted-foreground hidden sm:table-cell">Value</th>
                <th className="text-right py-2 px-2 font-medium text-muted-foreground">Gain/Loss</th>
                <th className="text-right py-2 px-2 font-medium text-muted-foreground hidden lg:table-cell">Alloc.</th>
                <th className="py-2 px-2 w-20"></th>
              </tr>
            </thead>
            <tbody>
              {positions.map((p) => {
                const isPositive = p.gain >= 0;
                return (
                  <tr
                    key={p.id}
                    className="border-b last:border-0"
                    data-testid={`row-position-${p.ticker.toLowerCase()}`}
                  >
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold">{p.ticker}</span>
                        <span className="text-xs text-muted-foreground hidden sm:inline truncate max-w-[120px]">
                          {p.companyName}
                        </span>
                        {p.gainPercent < -10 && p.holdingDays > 30 && (
                          <Badge variant="secondary" className="text-xs gap-1" data-testid={`badge-tlh-${p.ticker.toLowerCase()}`}>
                            <Scissors className="h-3 w-3" />
                            TLH
                          </Badge>
                        )}
                        {p.allocation > concentrationThreshold && (
                          <Badge variant="secondary" className="text-xs gap-1" data-testid={`badge-concentration-${p.ticker.toLowerCase()}`}>
                            <AlertTriangle className="h-3 w-3" />
                            {p.allocation.toFixed(0)}%
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono hidden sm:table-cell">{p.shares.toFixed(2)}</td>
                    <td className="py-3 px-2 text-right font-mono hidden md:table-cell">
                      ${p.purchasePrice.toFixed(2)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono hidden sm:table-cell">${p.currentPrice.toFixed(2)}</td>
                    <td className="py-3 px-2 text-right font-mono hidden sm:table-cell">{formatCurrency(p.currentValue)}</td>
                    <td className="py-3 px-2 text-right">
                      <div className={`flex items-center justify-end gap-1 ${isPositive ? "text-success" : "text-destructive"}`}>
                        <span className="font-mono text-xs">{formatCurrency(p.gain)}</span>
                        <Badge
                          variant="secondary"
                          className={`text-xs ${isPositive ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}
                        >
                          {formatPercent(p.gainPercent)}
                        </Badge>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right hidden lg:table-cell">
                      <span className="font-mono text-xs text-muted-foreground">{p.allocation.toFixed(1)}%</span>
                    </td>
                    <td className="py-3 px-2 w-16 sm:w-20">
                      <div className="flex items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onEdit(p)}
                          className="text-muted-foreground"
                          data-testid={`button-edit-${p.ticker.toLowerCase()}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onRemove(p)}
                          className="text-muted-foreground hover:text-destructive"
                          data-testid={`button-remove-${p.ticker.toLowerCase()}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
