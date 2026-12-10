import { useState, useCallback, useRef } from "react";
import { Loader2, Upload, FileSpreadsheet, CheckCircle2, XCircle } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split("\n").map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const headerLine = lines[0];
  const delimiter = headerLine.includes("\t") ? "\t" : ",";
  const headers = headerLine.split(delimiter).map(h => h.trim().replace(/^["']|["']$/g, ""));

  return lines.slice(1).map(line => {
    const values = line.split(delimiter).map(v => v.trim().replace(/^["']|["']$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = values[i] || "";
    });
    return row;
  });
}

interface CsvImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CsvImportDialog({ open, onOpenChange }: CsvImportDialogProps) {
  const { toast } = useToast();
  const [csvText, setCsvText] = useState("");
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number; failed: number; results: any[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setCsvText(text);
      setPreview(parseCSV(text).slice(0, 5));
      setImportResult(null);
    };
    reader.readAsText(file);
  }, []);

  const handleTextChange = useCallback((text: string) => {
    setCsvText(text);
    setPreview(parseCSV(text).slice(0, 5));
    setImportResult(null);
  }, []);

  const importMutation = useMutation({
    mutationFn: async (rows: Record<string, string>[]) => {
      const response = await apiRequest("POST", "/api/portfolio/import-csv", { rows });
      return response.json();
    },
    onSuccess: (data) => {
      setImportResult(data);
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      toast({
        title: "Import Complete",
        description: `${data.imported} positions imported, ${data.skipped} skipped, ${data.failed} failed`,
      });
    },
    onError: () => {
      toast({ title: "Import Failed", description: "Could not import CSV data", variant: "destructive" });
    },
  });

  const handleImport = () => {
    const rows = parseCSV(csvText);
    if (rows.length === 0) return;
    importMutation.mutate(rows);
  };

  const handleClose = () => {
    setCsvText("");
    setPreview([]);
    setImportResult(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o ? handleClose() : onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg md:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Import Portfolio from CSV
          </DialogTitle>
          <DialogDescription>
            Upload a CSV file or paste CSV data with columns: ticker/symbol, shares/quantity, purchasePrice/avgCost, companyName (optional), purchaseDate (optional)
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              data-testid="button-upload-csv-file"
            >
              <Upload className="h-4 w-4 mr-1" />
              Choose File
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
            <span className="text-xs text-muted-foreground">or paste CSV below</span>
          </div>

          <textarea
            className="w-full h-32 p-3 text-sm font-mono border rounded-md bg-background resize-none focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder={`ticker,shares,purchasePrice,companyName,purchaseDate\nAAPL,10,150.00,Apple Inc,2024-01-15\nGOOGL,5,140.00,Alphabet Inc,2024-03-01`}
            value={csvText}
            onChange={(e) => handleTextChange(e.target.value)}
            data-testid="textarea-csv-input"
          />

          {preview.length > 0 && !importResult && (
            <div className="border rounded-md overflow-x-auto">
              <div className="p-2 bg-muted/30 border-b text-xs font-medium text-muted-foreground">
                Preview ({parseCSV(csvText).length} rows detected)
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b">
                    {Object.keys(preview[0]).map((key) => (
                      <th key={key} className="text-left py-1.5 px-2 font-medium">{key}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, i) => (
                    <tr key={i} className="border-b last:border-0">
                      {Object.values(row).map((val, j) => (
                        <td key={j} className="py-1.5 px-2 font-mono">{val}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {parseCSV(csvText).length > 5 && (
                <div className="p-2 text-xs text-muted-foreground text-center">
                  ...and {parseCSV(csvText).length - 5} more rows
                </div>
              )}
            </div>
          )}

          {importResult && (
            <div className="space-y-2" data-testid="csv-import-results">
              <div className="flex items-center gap-4 text-sm">
                <Badge variant="secondary" className="bg-success/15 text-success gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  {importResult.imported} imported
                </Badge>
                {importResult.skipped > 0 && (
                  <Badge variant="secondary" className="gap-1">
                    {importResult.skipped} skipped
                  </Badge>
                )}
                {importResult.failed > 0 && (
                  <Badge variant="secondary" className="bg-destructive/15 text-destructive gap-1">
                    <XCircle className="h-3 w-3" />
                    {importResult.failed} failed
                  </Badge>
                )}
              </div>
              {importResult.results.filter((r: any) => r.status !== "imported").map((r: any, i: number) => (
                <div key={i} className="text-xs text-muted-foreground">
                  {r.ticker}: {r.error || r.status}
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          {importResult ? (
            <Button onClick={handleClose} data-testid="button-csv-done">Done</Button>
          ) : (
            <Button
              onClick={handleImport}
              disabled={preview.length === 0 || importMutation.isPending}
              data-testid="button-csv-import"
            >
              {importMutation.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
              Import {parseCSV(csvText).length} Positions
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
