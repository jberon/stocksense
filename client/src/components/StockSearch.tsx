import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, TrendingUp, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { StockSearchResult } from "@shared/schema";

interface StockSearchProps {
  onSelectStock: (symbol: string, name: string) => void;
  placeholder?: string;
}

export function StockSearch({ onSelectStock, placeholder = "Search stocks by ticker or company name..." }: StockSearchProps) {
  const [query, setQuery] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: results = [], isLoading: isSearching } = useQuery<StockSearchResult[]>({
    queryKey: [`/api/stocks/search?q=${encodeURIComponent(searchQuery)}`],
    enabled: searchQuery.length > 0,
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = () => {
    if (!query.trim()) return;
    setSearchQuery(query.trim());
    setShowResults(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleSelect = (result: StockSearchResult) => {
    onSelectStock(result.symbol, result.name);
    setQuery("");
    setSearchQuery("");
    setShowResults(false);
  };

  return (
    <div className="relative w-full max-w-xl" ref={containerRef}>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => results.length > 0 && setShowResults(true)}
            className="pl-10"
            data-testid="input-stock-search"
          />
        </div>
        <Button 
          onClick={handleSearch} 
          disabled={isSearching || !query.trim()}
          data-testid="button-search-stocks"
        >
          {isSearching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            "Search"
          )}
        </Button>
      </div>

      {showResults && results.length > 0 && (
        <Card className="absolute top-full left-0 right-0 mt-2 z-50 p-2 max-h-80 overflow-y-auto" data-testid="card-search-results">
          {results.map((result) => (
            <Button
              key={result.symbol}
              variant="ghost"
              onClick={() => handleSelect(result)}
              className="w-full flex items-center gap-3 p-3 h-auto justify-start"
              data-testid={`button-search-result-${result.symbol}`}
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0 text-left">
                <p className="font-semibold truncate" data-testid={`text-symbol-${result.symbol}`}>{result.symbol}</p>
                <p className="text-sm text-muted-foreground truncate" data-testid={`text-name-${result.symbol}`}>{result.name}</p>
              </div>
              <span className="text-xs text-muted-foreground" data-testid={`text-exchange-${result.symbol}`}>{result.exchange}</span>
            </Button>
          ))}
        </Card>
      )}

      {showResults && searchQuery && !isSearching && results.length === 0 && (
        <Card className="absolute top-full left-0 right-0 mt-2 z-50 p-6 text-center" data-testid="card-no-results">
          <p className="text-muted-foreground" data-testid="text-no-results">No stocks found for "{searchQuery}"</p>
        </Card>
      )}
    </div>
  );
}
