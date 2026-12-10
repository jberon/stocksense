import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { EnrichedPosition } from "@/lib/portfolio-utils";

interface EditPositionDialogProps {
  position: EnrichedPosition | null;
  onClose: () => void;
}

export function EditPositionDialog({ position, onClose }: EditPositionDialogProps) {
  const { toast } = useToast();
  const [shares, setShares] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");

  useEffect(() => {
    if (position) {
      setShares(position.shares.toString());
      setPurchasePrice(position.purchasePrice.toString());
      setPurchaseDate(position.purchaseDate || "");
    }
  }, [position]);

  const updateMutation = useMutation({
    mutationFn: async (data: { shares: number; purchasePrice: number; purchaseDate?: string }) => {
      const response = await apiRequest("PATCH", `/api/portfolio/${position!.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      toast({ title: "Position Updated", description: `${position?.ticker} has been updated` });
      onClose();
    },
    onError: () => {
      toast({ title: "Update Failed", description: "Failed to update position", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const s = parseFloat(shares);
    const pp = parseFloat(purchasePrice);
    if (isNaN(s) || s <= 0 || isNaN(pp) || pp <= 0) return;
    updateMutation.mutate({
      shares: s,
      purchasePrice: pp,
      ...(purchaseDate ? { purchaseDate } : {}),
    });
  };

  return (
    <Dialog open={!!position} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit {position?.ticker}</DialogTitle>
          <DialogDescription>Update the details for your {position?.companyName} position.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-shares">Number of Shares</Label>
              <Input
                id="edit-shares"
                type="number"
                step="0.01"
                min="0"
                value={shares}
                onChange={(e) => setShares(e.target.value)}
                data-testid="input-edit-shares"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-price">Purchase Price per Share</Label>
              <Input
                id="edit-price"
                type="number"
                step="0.01"
                min="0"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                data-testid="input-edit-price"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-date">Purchase Date</Label>
              <Input
                id="edit-date"
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                data-testid="input-edit-date"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={updateMutation.isPending} data-testid="button-save-edit">
              {updateMutation.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
