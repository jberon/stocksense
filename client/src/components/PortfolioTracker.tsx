import { useState } from "react";
import { Plus, Trash2, TrendingUp, TrendingDown, DollarSign, PieChart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { StockPosition } from "@shared/schema";

interface PortfolioTrackerProps {
  positions: StockPosition[];
  onAddPosition: (ticker: string, companyName: string, shares: number, purchasePrice: number) => void;
  onRemovePosition: (id: string) => void;
  selectedStock?: { symbol: string; name: string; currentPrice: number } | null;
}

function formatCurrency(num: number): string {
  return num.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function formatPercent(num: number): string {
  const sign = num > 0 ? "+" : "";
  return `${sign}${num.toFixed(2)}%`;
}

function PositionRow({ position, onRemove }: { position: StockPosition; onRemove: () => void }) {
  const costBasis = position.shares * position.purchasePrice;
  const currentValue = position.shares * position.currentPrice;
  const gain = currentValue - costBasis;
  const gainPercent = ((currentValue - costBasis) / costBasis) * 100;
  const isPositive = gain > 0;

  return (
    <div className="flex items-center gap-4 p-4 rounded-lg border border-border" data-testid={`position-${position.ticker}`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold">{position.ticker}</span>
          <span className="text-sm text-muted-foreground truncate">{position.companyName}</span>
        </div>
        <div className="flex items-center gap-4 mt-1 text-sm">
          <span className="text-muted-foreground">{position.shares} shares</span>
          <span className="text-muted-foreground">@ {formatCurrency(position.purchasePrice)}</span>
        </div>
      </div>
      <div className="text-right">
        <p className="font-mono font-semibold">{formatCurrency(currentValue)}</p>
        <div className={`flex items-center justify-end gap-1 text-sm ${isPositive ? "text-success" : "text-destructive"}`}>
          {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          <span className="font-mono">{formatCurrency(Math.abs(gain))}</span>
          <span className="font-mono">({formatPercent(gainPercent)})</span>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={onRemove}
        className="text-muted-foreground hover:text-destructive"
        data-testid={`button-remove-${position.ticker}`}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function PortfolioTracker({ positions, onAddPosition, onRemovePosition, selectedStock }: PortfolioTrackerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [ticker, setTicker] = useState(selectedStock?.symbol || "");
  const [companyName, setCompanyName] = useState(selectedStock?.name || "");
  const [shares, setShares] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");

  const totalCostBasis = positions.reduce((sum, p) => sum + p.shares * p.purchasePrice, 0);
  const totalValue = positions.reduce((sum, p) => sum + p.shares * p.currentPrice, 0);
  const totalGain = totalValue - totalCostBasis;
  const totalGainPercent = totalCostBasis > 0 ? ((totalValue - totalCostBasis) / totalCostBasis) * 100 : 0;
  const isPositive = totalGain > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticker || !shares || !purchasePrice) return;
    onAddPosition(ticker.toUpperCase(), companyName || ticker.toUpperCase(), parseFloat(shares), parseFloat(purchasePrice));
    setTicker("");
    setCompanyName("");
    setShares("");
    setPurchasePrice("");
    setIsOpen(false);
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open && selectedStock) {
      setTicker(selectedStock.symbol);
      setCompanyName(selectedStock.name);
    }
  };

  return (
    <Card data-testid="portfolio-tracker">
      <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap space-y-0">
        <div className="flex items-center gap-2">
          <PieChart className="h-5 w-5 text-primary" />
          <CardTitle>Portfolio Tracker</CardTitle>
        </div>
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-position">
              <Plus className="h-4 w-4 mr-1" />
              Add Position
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Position</DialogTitle>
              <DialogDescription>
                Enter the details of your stock position to track your gains or losses.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="ticker">Ticker Symbol</Label>
                  <Input
                    id="ticker"
                    value={ticker}
                    onChange={(e) => setTicker(e.target.value.toUpperCase())}
                    placeholder="e.g., AAPL"
                    data-testid="input-ticker"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="companyName">Company Name (optional)</Label>
                  <Input
                    id="companyName"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g., Apple Inc."
                    data-testid="input-company-name"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="shares">Number of Shares</Label>
                  <Input
                    id="shares"
                    type="number"
                    step="0.01"
                    min="0"
                    value={shares}
                    onChange={(e) => setShares(e.target.value)}
                    placeholder="e.g., 10"
                    data-testid="input-shares"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="purchasePrice">Purchase Price per Share</Label>
                  <Input
                    id="purchasePrice"
                    type="number"
                    step="0.01"
                    min="0"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    placeholder="e.g., 150.00"
                    data-testid="input-purchase-price"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={!ticker || !shares || !purchasePrice} data-testid="button-submit-position">
                  Add to Portfolio
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {positions.length > 0 && (
          <div className="grid sm:grid-cols-3 gap-4 mb-6 p-4 bg-muted/50 rounded-lg">
            <div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <DollarSign className="h-3 w-3" />
                Total Value
              </p>
              <p className="text-xl font-bold font-mono" data-testid="text-total-value">{formatCurrency(totalValue)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Cost Basis</p>
              <p className="text-xl font-bold font-mono">{formatCurrency(totalCostBasis)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Gain/Loss</p>
              <div className={`flex items-center gap-2 ${isPositive ? "text-success" : "text-destructive"}`}>
                {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                <p className="text-xl font-bold font-mono" data-testid="text-total-gain">
                  {formatCurrency(Math.abs(totalGain))}
                </p>
                <Badge variant="secondary" className={isPositive ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}>
                  {formatPercent(totalGainPercent)}
                </Badge>
              </div>
            </div>
          </div>
        )}

        {positions.length === 0 ? (
          <div className="text-center py-8">
            <PieChart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-2">No positions tracked yet</p>
            <p className="text-sm text-muted-foreground">Add your holdings to track your portfolio performance</p>
          </div>
        ) : (
          <div className="space-y-3">
            {positions.map((position) => (
              <PositionRow
                key={position.id}
                position={position}
                onRemove={() => onRemovePosition(position.id)}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
