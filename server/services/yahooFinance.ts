import type { PricePoint } from "@shared/schema";
import { getCached, getStaleCached, setCache } from "./cache";

export type TimeRange = "1M" | "3M" | "6M" | "1Y" | "5Y" | "MAX";

export function getDateCutoff(range: TimeRange): Date {
  const now = new Date();
  switch (range) {
    case "1M": return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    case "3M": return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    case "6M": return new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
    case "1Y": return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    case "5Y": return new Date(now.getTime() - 5 * 365 * 24 * 60 * 60 * 1000);
    case "MAX": return new Date(2000, 0, 1);
  }
}

export function getYahooRange(range: TimeRange): { range: string; interval: string } {
  switch (range) {
    case "1M": return { range: "1mo", interval: "1d" };
    case "3M": return { range: "3mo", interval: "1d" };
    case "6M": return { range: "6mo", interval: "1d" };
    case "1Y": return { range: "1y", interval: "1wk" };
    case "5Y": return { range: "5y", interval: "1mo" };
    case "MAX": return { range: "max", interval: "1mo" };
  }
}

export async function getStockHistory(symbol: string, range: TimeRange = "1M"): Promise<PricePoint[]> {
  const normalizedSymbol = symbol.toUpperCase().trim();
  const cacheKey = `history:${normalizedSymbol}:${range}`;
  const cached = getCached<PricePoint[]>(cacheKey);
  if (cached) return cached;

  try {
    const { range: yahooRange, interval } = getYahooRange(range);
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(normalizedSymbol)}?range=${yahooRange}&interval=${interval}`;

    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; StockSenseAI/1.0)" },
    });

    if (!response.ok) {
      throw new Error(`Yahoo Finance API error: ${response.status}`);
    }

    const data = await response.json();
    const result = data?.chart?.result?.[0];

    if (!result || !result.timestamp || result.timestamp.length === 0) {
      const staleHistory = getStaleCached<PricePoint[]>(cacheKey);
      if (staleHistory) return staleHistory;
      throw new Error(`No historical data found for ${normalizedSymbol}`);
    }

    const quotes = result.indicators?.quote?.[0];
    if (!quotes) {
      throw new Error(`No price data found for ${normalizedSymbol}`);
    }

    const history: PricePoint[] = result.timestamp
      .map((ts: number, i: number) => {
        const close = quotes.close?.[i];
        if (close === null || close === undefined) return null;
        return {
          date: new Date(ts * 1000).toISOString().split("T")[0],
          open: parseFloat((quotes.open?.[i] || close).toFixed(2)),
          high: parseFloat((quotes.high?.[i] || close).toFixed(2)),
          low: parseFloat((quotes.low?.[i] || close).toFixed(2)),
          close: parseFloat(close.toFixed(2)),
          volume: quotes.volume?.[i] || 0,
        };
      })
      .filter(Boolean) as PricePoint[];

    setCache(cacheKey, history);
    return history;
  } catch (error) {
    console.error("Stock history error:", error);
    const staleHistory = getStaleCached<PricePoint[]>(cacheKey);
    if (staleHistory) return staleHistory;
    throw error;
  }
}

export async function getSPYBenchmark(range: string = "1Y"): Promise<{ returnPercent: number; currentPrice: number; startPrice: number }> {
  const cacheKey = `benchmark:SPY:${range}`;
  const cached = getCached<{ returnPercent: number; currentPrice: number; startPrice: number }>(cacheKey);
  if (cached) return cached;

  try {
    const history = await getStockHistory("SPY", range as TimeRange);
    if (history.length < 2) {
      return { returnPercent: 0, currentPrice: 0, startPrice: 0 };
    }
    const startPrice = history[0].close;
    const currentPrice = history[history.length - 1].close;
    const returnPercent = ((currentPrice - startPrice) / startPrice) * 100;

    const result = { returnPercent: parseFloat(returnPercent.toFixed(2)), currentPrice, startPrice };
    setCache(cacheKey, result);
    return result;
  } catch (error) {
    console.warn("SPY benchmark fetch failed:", error);
    return { returnPercent: 0, currentPrice: 0, startPrice: 0 };
  }
}

const INDEX_NAMES: Record<string, string> = {
  "^GSPC": "S&P 500",
  "^IXIC": "NASDAQ Composite",
  "^DJI": "Dow Jones",
  "^RUT": "Russell 2000",
};

export async function getMarketOverview(): Promise<{ symbol: string; name: string; price: number; change: number; changePercent: number }[]> {
  const cacheKey = "market:overview";
  const cached = getCached<{ symbol: string; name: string; price: number; change: number; changePercent: number }[]>(cacheKey);
  if (cached) return cached;

  const symbols = ["^GSPC", "^IXIC", "^DJI", "^RUT"];

  try {
    const results = await Promise.allSettled(
      symbols.map(async (symbol) => {
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=5m`;
        const response = await fetch(url, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; StockSenseAI/1.0)" },
        });
        if (!response.ok) throw new Error(`Yahoo Finance API error: ${response.status}`);
        const data = await response.json();
        const result = data?.chart?.result?.[0];
        if (!result) throw new Error(`No data for ${symbol}`);

        const meta = result.meta;
        const price = parseFloat((meta.regularMarketPrice || 0).toFixed(2));
        const previousClose = meta.chartPreviousClose || meta.previousClose || 0;
        const change = parseFloat((price - previousClose).toFixed(2));
        const changePercent = previousClose !== 0 ? parseFloat(((change / previousClose) * 100).toFixed(2)) : 0;

        return {
          symbol,
          name: INDEX_NAMES[symbol] || symbol,
          price,
          change,
          changePercent,
        };
      })
    );

    const overview = results
      .filter((r): r is PromiseFulfilledResult<{ symbol: string; name: string; price: number; change: number; changePercent: number }> => r.status === "fulfilled")
      .map((r) => r.value);

    if (overview.length > 0) {
      setCache(cacheKey, overview);
    }
    return overview;
  } catch (error) {
    console.error("Market overview error:", error);
    const stale = getStaleCached<{ symbol: string; name: string; price: number; change: number; changePercent: number }[]>(cacheKey);
    if (stale) return stale;
    throw error;
  }
}

export interface MarketMover {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
}

export interface MarketMoversData {
  gainers: MarketMover[];
  losers: MarketMover[];
}

const LARGE_CAP_SYMBOLS = ["SPY", "AAPL", "MSFT", "GOOGL", "AMZN", "NVDA", "TSLA", "META", "JPM", "V", "JNJ", "WMT", "XOM", "UNH", "BAC"];

async function fetchScreener(scrId: string): Promise<MarketMover[]> {
  const url = `https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved?scrIds=${scrId}&count=5`;
  const response = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; StockSenseAI/1.0)" },
  });
  if (!response.ok) throw new Error(`Screener API error: ${response.status}`);
  const data = await response.json();
  const quotes = data?.finance?.result?.[0]?.quotes;
  if (!Array.isArray(quotes) || quotes.length === 0) throw new Error("No screener results");
  return quotes.slice(0, 5).map((q: any) => ({
    symbol: q.symbol || "",
    name: q.shortName || q.longName || q.symbol || "",
    price: parseFloat((q.regularMarketPrice || 0).toFixed(2)),
    change: parseFloat((q.regularMarketChange || 0).toFixed(2)),
    changePercent: parseFloat((q.regularMarketChangePercent || 0).toFixed(2)),
  }));
}

async function fetchMoversFromQuotes(): Promise<MarketMoversData> {
  const { getStockQuote } = await import("./stockData");
  const results = await Promise.allSettled(
    LARGE_CAP_SYMBOLS.map(async (symbol) => {
      const quote = await getStockQuote(symbol);
      return {
        symbol: quote.symbol,
        name: quote.companyName,
        price: quote.currentPrice,
        change: quote.change,
        changePercent: quote.changePercent,
      };
    })
  );
  const movers = results
    .filter((r): r is PromiseFulfilledResult<MarketMover> => r.status === "fulfilled")
    .map((r) => r.value);
  const sorted = [...movers].sort((a, b) => b.changePercent - a.changePercent);
  return {
    gainers: sorted.filter((m) => m.changePercent > 0).slice(0, 5),
    losers: sorted.filter((m) => m.changePercent < 0).sort((a, b) => a.changePercent - b.changePercent).slice(0, 5),
  };
}

export async function getMarketMovers(): Promise<MarketMoversData> {
  const cacheKey = "market:movers";
  const cached = getCached<MarketMoversData>(cacheKey);
  if (cached) return cached;

  try {
    const [gainers, losers] = await Promise.all([
      fetchScreener("day_gainers"),
      fetchScreener("day_losers"),
    ]);
    const result: MarketMoversData = { gainers, losers };
    setCache(cacheKey, result);
    return result;
  } catch (error) {
    console.warn("Yahoo screener failed, falling back to quote-based movers:", error);
    try {
      const result = await fetchMoversFromQuotes();
      if (result.gainers.length > 0 || result.losers.length > 0) {
        setCache(cacheKey, result);
      }
      return result;
    } catch (fallbackError) {
      console.error("Market movers fallback error:", fallbackError);
      const stale = getStaleCached<MarketMoversData>(cacheKey);
      if (stale) return stale;
      return { gainers: [], losers: [] };
    }
  }
}

const SECTOR_ETFS: Record<string, string> = {
  XLK: "Technology",
  XLV: "Healthcare",
  XLF: "Financials",
  XLE: "Energy",
  XLY: "Consumer Discretionary",
  XLP: "Consumer Staples",
  XLI: "Industrials",
  XLU: "Utilities",
  XLRE: "Real Estate",
  XLB: "Materials",
  XLC: "Communication",
};

export async function getSectorPerformance(): Promise<{ symbol: string; name: string; changePercent: number; price: number }[]> {
  const cacheKey = "market:sectors";
  const cached = getCached<{ symbol: string; name: string; changePercent: number; price: number }[]>(cacheKey);
  if (cached) return cached;

  const symbols = Object.keys(SECTOR_ETFS);

  try {
    const { getStockQuote } = await import("./stockData");
    const results = await Promise.allSettled(
      symbols.map(async (symbol) => {
        const quote = await getStockQuote(symbol);
        return {
          symbol,
          name: SECTOR_ETFS[symbol],
          changePercent: quote.changePercent,
          price: quote.currentPrice,
        };
      })
    );

    const sectors = results
      .filter((r): r is PromiseFulfilledResult<{ symbol: string; name: string; changePercent: number; price: number }> => r.status === "fulfilled")
      .map((r) => r.value)
      .sort((a, b) => b.changePercent - a.changePercent);

    if (sectors.length > 0) {
      setCache(cacheKey, sectors);
    }
    return sectors;
  } catch (error) {
    console.error("Sector performance error:", error);
    const stale = getStaleCached<{ symbol: string; name: string; changePercent: number; price: number }[]>(cacheKey);
    if (stale) return stale;
    throw error;
  }
}
