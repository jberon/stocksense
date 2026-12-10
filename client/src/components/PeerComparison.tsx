import { useQuery } from "@tanstack/react-query";
import { Users, TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface PeerComparisonProps {
  symbol: string;
  currentQuote?: {
    symbol: string;
    companyName: string;
    currentPrice: number;
    change: number;
    changePercent: number;
    peRatio?: number;
    marketCap?: number;
    week52High?: number;
    week52Low?: number;
  } | null;
}

interface PeerData {
  symbol: string;
  companyName: string;
  currentPrice: number;
  change: number;
  changePercent: number;
  peRatio: number | null;
  marketCap: number | null;
  dividendYield: number | null;
  week52High: number | null;
  week52Low: number | null;
}

function formatMarketCap(cap: number | null): string {
  if (!cap) return "N/A";
  if (cap >= 1e12) return `$${(cap / 1e12).toFixed(1)}T`;
  if (cap >= 1e9) return `$${(cap / 1e9).toFixed(1)}B`;
  if (cap >= 1e6) return `$${(cap / 1e6).toFixed(0)}M`;
  return `$${cap.toLocaleString()}`;
}

export function PeerComparison({ symbol, currentQuote }: PeerComparisonProps) {
  const { data: peers, isLoading } = useQuery<PeerData[]>({
    queryKey: [`/api/stocks/peers/${symbol}`],
    enabled: !!symbol,
  });

  if (isLoading) {
    return (
      <Card data-testid="peer-comparison">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Peer Comparison</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Change</TableHead>
                  <TableHead className="hidden sm:table-cell">P/E Ratio</TableHead>
                  <TableHead className="hidden md:table-cell">Market Cap</TableHead>
                  <TableHead className="hidden md:table-cell">52W Range</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!peers || peers.length === 0) {
    if (!currentQuote) {
      return (
        <Card data-testid="card-peers-empty">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-5 w-5" />
              Peer Comparison
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">No peer data available for this stock.</p>
          </CardContent>
        </Card>
      );
    }
  }

  const allStocks: PeerData[] = [];

  if (currentQuote) {
    allStocks.push({
      symbol: currentQuote.symbol,
      companyName: currentQuote.companyName,
      currentPrice: currentQuote.currentPrice,
      change: currentQuote.change,
      changePercent: currentQuote.changePercent,
      peRatio: currentQuote.peRatio ?? null,
      marketCap: currentQuote.marketCap ?? null,
      dividendYield: null,
      week52High: currentQuote.week52High ?? null,
      week52Low: currentQuote.week52Low ?? null,
    });
  }

  if (peers) {
    allStocks.push(...peers);
  }

  if (allStocks.length === 0) return null;

  return (
    <Card data-testid="peer-comparison" className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Peer Comparison</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="px-2 sm:px-6">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="whitespace-nowrap">Company</TableHead>
                <TableHead className="whitespace-nowrap">Price</TableHead>
                <TableHead className="whitespace-nowrap">Change</TableHead>
                <TableHead className="hidden sm:table-cell whitespace-nowrap">P/E</TableHead>
                <TableHead className="hidden md:table-cell whitespace-nowrap">Mkt Cap</TableHead>
                <TableHead className="hidden md:table-cell whitespace-nowrap">52W Range</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {allStocks.map((stock) => {
                const isCurrent = currentQuote && stock.symbol === currentQuote.symbol;
                const isPositive = stock.changePercent > 0;
                const isNegative = stock.changePercent < 0;

                return (
                  <TableRow
                    key={stock.symbol}
                    className={isCurrent ? "bg-primary/5" : ""}
                    data-testid={isCurrent ? "peer-row-current" : `peer-row-${stock.symbol}`}
                  >
                    <TableCell className="whitespace-nowrap">
                      <div>
                        <Badge variant="outline">{stock.symbol}</Badge>
                        <p className="text-xs text-muted-foreground mt-1 max-w-[100px] truncate">{stock.companyName}</p>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span className="font-mono text-sm">${typeof stock.currentPrice === 'number' ? stock.currentPrice.toFixed(2) : 'N/A'}</span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className={`flex items-center gap-1 text-sm ${isPositive ? "text-success" : isNegative ? "text-destructive" : ""}`}>
                        {isPositive ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : isNegative ? (
                          <TrendingDown className="h-3 w-3" />
                        ) : null}
                        <span className="font-mono">
                          {isPositive ? "+" : ""}{typeof stock.changePercent === 'number' ? stock.changePercent.toFixed(2) : '0.00'}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell whitespace-nowrap">
                      <span className="font-mono text-sm">
                        {stock.peRatio !== null && typeof stock.peRatio === 'number' ? stock.peRatio.toFixed(1) : "N/A"}
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell whitespace-nowrap">
                      <span className="font-mono text-sm">{formatMarketCap(stock.marketCap)}</span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell whitespace-nowrap">
                      <span className="font-mono text-sm">
                        {stock.week52Low !== null && stock.week52High !== null && typeof stock.week52Low === 'number' && typeof stock.week52High === 'number'
                          ? `$${stock.week52Low.toFixed(0)} - $${stock.week52High.toFixed(0)}`
                          : "N/A"}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
