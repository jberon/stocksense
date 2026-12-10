import { useState, useCallback } from "react";
import { Loader2, Plus, Calendar } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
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
} from "@/components/ui/dialog";
import { StockSearch } from "@/components/StockSearch";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AddPositionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddPositionDialog({ open, onOpenChange }: AddPositionDialogProps) {
  const { toast } = useToast();
  const [ticker, setTicker] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [shares, setShares] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [fetchingPrice, setFetchingPrice] = useState(false);

  const handleStockSelect = useCallback(async (symbol: string, name: string) => {
    setTicker(symbol);
    setCompanyName(name);
    setFetchingPrice(true);
    try {
      const res = await fetch(`/api/stocks/quote/${encodeURIComponent(symbol)}`);
      if (!res.ok) throw new Error("Quote fetch failed");
      const quote = await res.json();
      if (quote.currentPrice) {
        setPurchasePrice(quote.currentPrice.toFixed(2));
      }
    } catch {
      toast({ title: "Could not fetch current price", description: "You can enter the purchase price manually", variant: "destructive" });
    }
    setFetchingPrice(false);
  }, []);

  const addMutation = useMutation({
    mutationFn: async (data: { ticker: string; companyName: string; shares: number; purchasePrice: number; purchaseDate?: string }) => {
      const response = await apiRequest("POST", "/api/portfolio", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      toast({ title: "Position Added", description: `${ticker} has been added to your portfolio` });
      setTicker("");
      setCompanyName("");
      setShares("");
      setPurchasePrice("");
      setPurchaseDate("");
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Failed to Add", description: "Could not add position. Please check the ticker and try again.", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const s = parseFloat(shares);
    const pp = parseFloat(purchasePrice);
    if (!ticker || isNaN(s) || s <= 0 || isNaN(pp) || pp <= 0) return;
    addMutation.mutate({
      ticker: ticker.toUpperCase(),
      companyName: companyName || ticker.toUpperCase(),
      shares: s,
      purchasePrice: pp,
      ...(purchaseDate ? { purchaseDate } : {}),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Position</DialogTitle>
          <DialogDescription>Search for a stock to add to your portfolio.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Search Stock</Label>
              <StockSearch
                onSelectStock={handleStockSelect}
                placeholder="Search by ticker or company name..."
              />
              {ticker && (
                <div className="flex items-center gap-2 p-2 rounded-md bg-muted/30">
                  <Badge variant="secondary" data-testid="badge-selected-ticker">{ticker}</Badge>
                  <span className="text-sm text-muted-foreground truncate">{companyName}</span>
                  {fetchingPrice && <Loader2 className="h-3 w-3 animate-spin ml-auto" />}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="add-shares">Shares</Label>
                <Input
                  id="add-shares"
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
                <Label htmlFor="add-price">Purchase Price</Label>
                <Input
                  id="add-price"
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
            <div className="grid gap-2">
              <Label htmlFor="add-date">
                <Calendar className="h-3 w-3 inline mr-1" />
                Purchase Date (optional)
              </Label>
              <Input
                id="add-date"
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                data-testid="input-purchase-date"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={!ticker || !shares || !purchasePrice || addMutation.isPending} data-testid="button-submit-position">
              {addMutation.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
              Add to Portfolio
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
