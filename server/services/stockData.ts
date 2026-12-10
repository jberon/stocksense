import type { StockQuote, StockSearchResult, NewsArticle, PricePoint, EarningsData, DividendData } from "@shared/schema";
import { openai } from "./aiAnalysis";
import { getCached, getStaleCached, setCache, withCache } from "./cache";
import { fetchFinnhub } from "./finnhubClient";

export { getCached, getStaleCached, setCache } from "./cache";
export { fetchFinnhub, FINNHUB_API_KEY, BASE_URL } from "./finnhubClient";
export { getStockHistory, getDateCutoff, getYahooRange, getSPYBenchmark, getMarketOverview, getSectorPerformance, getMarketMovers } from "./yahooFinance";
export type { MarketMover, MarketMoversData } from "./yahooFinance";
export type { TimeRange } from "./yahooFinance";
export { calculateSMA, calculateEMA, calculateRSI } from "./technicalIndicators";
export { computePortfolioRisk, computeCorrelation } from "./riskCalculations";
export type { PortfolioRiskMetrics } from "./riskCalculations";

export const COMPANY_NICKNAMES: Record<string, { symbol: string; name: string }> = {
  "mongo": { symbol: "MDB", name: "MongoDB Inc" },
  "mongodb": { symbol: "MDB", name: "MongoDB Inc" },
  "google": { symbol: "GOOGL", name: "Alphabet Inc (Google)" },
  "alphabet": { symbol: "GOOGL", name: "Alphabet Inc" },
  "facebook": { symbol: "META", name: "Meta Platforms Inc" },
  "meta": { symbol: "META", name: "Meta Platforms Inc" },
  "amazon": { symbol: "AMZN", name: "Amazon.com Inc" },
  "apple": { symbol: "AAPL", name: "Apple Inc" },
  "microsoft": { symbol: "MSFT", name: "Microsoft Corporation" },
  "tesla": { symbol: "TSLA", name: "Tesla Inc" },
  "netflix": { symbol: "NFLX", name: "Netflix Inc" },
  "nvidia": { symbol: "NVDA", name: "NVIDIA Corporation" },
  "snapchat": { symbol: "SNAP", name: "Snap Inc" },
  "snap": { symbol: "SNAP", name: "Snap Inc" },
  "twitter": { symbol: "X", name: "X Corp (formerly Twitter)" },
  "uber": { symbol: "UBER", name: "Uber Technologies Inc" },
  "lyft": { symbol: "LYFT", name: "Lyft Inc" },
  "airbnb": { symbol: "ABNB", name: "Airbnb Inc" },
  "spotify": { symbol: "SPOT", name: "Spotify Technology SA" },
  "paypal": { symbol: "PYPL", name: "PayPal Holdings Inc" },
  "shopify": { symbol: "SHOP", name: "Shopify Inc" },
  "square": { symbol: "SQ", name: "Block Inc (formerly Square)" },
  "block": { symbol: "SQ", name: "Block Inc" },
  "coinbase": { symbol: "COIN", name: "Coinbase Global Inc" },
  "robinhood": { symbol: "HOOD", name: "Robinhood Markets Inc" },
  "disney": { symbol: "DIS", name: "The Walt Disney Company" },
  "coca-cola": { symbol: "KO", name: "The Coca-Cola Company" },
  "coke": { symbol: "KO", name: "The Coca-Cola Company" },
  "pepsi": { symbol: "PEP", name: "PepsiCo Inc" },
  "pepsico": { symbol: "PEP", name: "PepsiCo Inc" },
  "walmart": { symbol: "WMT", name: "Walmart Inc" },
  "target": { symbol: "TGT", name: "Target Corporation" },
  "costco": { symbol: "COST", name: "Costco Wholesale Corporation" },
  "starbucks": { symbol: "SBUX", name: "Starbucks Corporation" },
  "mcdonalds": { symbol: "MCD", name: "McDonald's Corporation" },
  "mcdonald's": { symbol: "MCD", name: "McDonald's Corporation" },
  "boeing": { symbol: "BA", name: "The Boeing Company" },
  "intel": { symbol: "INTC", name: "Intel Corporation" },
  "amd": { symbol: "AMD", name: "Advanced Micro Devices Inc" },
  "berkshire": { symbol: "BRK.B", name: "Berkshire Hathaway Inc" },
  "jpmorgan": { symbol: "JPM", name: "JPMorgan Chase & Co" },
  "jp morgan": { symbol: "JPM", name: "JPMorgan Chase & Co" },
  "goldman": { symbol: "GS", name: "Goldman Sachs Group Inc" },
  "goldman sachs": { symbol: "GS", name: "Goldman Sachs Group Inc" },
  "visa": { symbol: "V", name: "Visa Inc" },
  "mastercard": { symbol: "MA", name: "Mastercard Incorporated" },
  "salesforce": { symbol: "CRM", name: "Salesforce Inc" },
  "oracle": { symbol: "ORCL", name: "Oracle Corporation" },
  "adobe": { symbol: "ADBE", name: "Adobe Inc" },
  "zoom": { symbol: "ZM", name: "Zoom Video Communications" },
  "palantir": { symbol: "PLTR", name: "Palantir Technologies Inc" },
  "crowdstrike": { symbol: "CRWD", name: "CrowdStrike Holdings Inc" },
  "snowflake": { symbol: "SNOW", name: "Snowflake Inc" },
  "datadog": { symbol: "DDOG", name: "Datadog Inc" },
  "twilio": { symbol: "TWLO", name: "Twilio Inc" },
  "roku": { symbol: "ROKU", name: "Roku Inc" },
  "pinterest": { symbol: "PINS", name: "Pinterest Inc" },
  "draftkings": { symbol: "DKNG", name: "DraftKings Inc" },
  "roblox": { symbol: "RBLX", name: "Roblox Corporation" },
  "rivian": { symbol: "RIVN", name: "Rivian Automotive Inc" },
  "lucid": { symbol: "LCID", name: "Lucid Group Inc" },
  "nio": { symbol: "NIO", name: "NIO Inc" },
  "ford": { symbol: "F", name: "Ford Motor Company" },
  "gm": { symbol: "GM", name: "General Motors Company" },
  "general motors": { symbol: "GM", name: "General Motors Company" },
  "nike": { symbol: "NKE", name: "NIKE Inc" },
  "lululemon": { symbol: "LULU", name: "Lululemon Athletica Inc" },
  "johnson": { symbol: "JNJ", name: "Johnson & Johnson" },
  "johnson & johnson": { symbol: "JNJ", name: "Johnson & Johnson" },
  "pfizer": { symbol: "PFE", name: "Pfizer Inc" },
  "moderna": { symbol: "MRNA", name: "Moderna Inc" },
  "eli lilly": { symbol: "LLY", name: "Eli Lilly and Company" },
  "lilly": { symbol: "LLY", name: "Eli Lilly and Company" },
  "unitedhealth": { symbol: "UNH", name: "UnitedHealth Group Inc" },
  "exxon": { symbol: "XOM", name: "Exxon Mobil Corporation" },
  "chevron": { symbol: "CVX", name: "Chevron Corporation" },
  "procter": { symbol: "PG", name: "Procter & Gamble Company" },
  "procter & gamble": { symbol: "PG", name: "Procter & Gamble Company" },
  "home depot": { symbol: "HD", name: "The Home Depot Inc" },
  "lowes": { symbol: "LOW", name: "Lowe's Companies Inc" },
  "lowe's": { symbol: "LOW", name: "Lowe's Companies Inc" },
  "at&t": { symbol: "T", name: "AT&T Inc" },
  "att": { symbol: "T", name: "AT&T Inc" },
  "verizon": { symbol: "VZ", name: "Verizon Communications Inc" },
  "t-mobile": { symbol: "TMUS", name: "T-Mobile US Inc" },
  "comcast": { symbol: "CMCSA", name: "Comcast Corporation" },
  "broadcom": { symbol: "AVGO", name: "Broadcom Inc" },
  "ibm": { symbol: "IBM", name: "International Business Machines" },
  "cisco": { symbol: "CSCO", name: "Cisco Systems Inc" },
  "qualcomm": { symbol: "QCOM", name: "QUALCOMM Incorporated" },
  "micron": { symbol: "MU", name: "Micron Technology Inc" },
  "arm": { symbol: "ARM", name: "Arm Holdings plc" },
  "doordash": { symbol: "DASH", name: "DoorDash Inc" },
  "instacart": { symbol: "CART", name: "Maplebear Inc (Instacart)" },
  "reddit": { symbol: "RDDT", name: "Reddit Inc" },
  "duolingo": { symbol: "DUOL", name: "Duolingo Inc" },
  "unity": { symbol: "U", name: "Unity Software Inc" },
  "elastic": { symbol: "ESTC", name: "Elastic NV" },
  "cloudflare": { symbol: "NET", name: "Cloudflare Inc" },
  "sofi": { symbol: "SOFI", name: "SoFi Technologies Inc" },
  "affirm": { symbol: "AFRM", name: "Affirm Holdings Inc" },
  "dell": { symbol: "DELL", name: "Dell Technologies Inc" },
  "hp": { symbol: "HPQ", name: "HP Inc" },
  "sony": { symbol: "SONY", name: "Sony Group Corporation" },
  "samsung": { symbol: "SSNLF", name: "Samsung Electronics Co Ltd" },
};

function getLocalMatches(query: string): StockSearchResult[] {
  const lowerQuery = query.toLowerCase().trim();
  if (lowerQuery.length < 3) return [];

  const exactMatches: StockSearchResult[] = [];
  const prefixMatches: StockSearchResult[] = [];
  const seenSymbols = new Set<string>();

  for (const [nickname, info] of Object.entries(COMPANY_NICKNAMES)) {
    if (seenSymbols.has(info.symbol)) continue;

    if (nickname === lowerQuery) {
      seenSymbols.add(info.symbol);
      exactMatches.push({
        symbol: info.symbol,
        name: info.name,
        type: "Equity",
        exchange: "US",
      });
    } else if (nickname.startsWith(lowerQuery) || lowerQuery.startsWith(nickname)) {
      seenSymbols.add(info.symbol);
      prefixMatches.push({
        symbol: info.symbol,
        name: info.name,
        type: "Equity",
        exchange: "US",
      });
    }
  }

  return [...exactMatches, ...prefixMatches];
}

export async function searchStocks(query: string): Promise<StockSearchResult[]> {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) return [];

  const cacheKey = `search:${normalizedQuery.toUpperCase()}`;
  const localMatches = getLocalMatches(normalizedQuery);

  return withCache(cacheKey, async () => {
    const data = await fetchFinnhub("/search", { q: normalizedQuery });

    const matches = data.result || [];
    const apiResults: StockSearchResult[] = matches
      .filter((match: any) => match.type === "Common Stock" || match.type === "ETP" || match.type === "ADR")
      .map((match: any) => ({
        symbol: match.symbol,
        name: match.description || match.symbol,
        type: match.type || "Equity",
        exchange: match.displaySymbol || "US",
      }));

    const seenSymbols = new Set(localMatches.map(r => r.symbol));
    const merged = [...localMatches];
    for (const result of apiResults) {
      if (!seenSymbols.has(result.symbol)) {
        seenSymbols.add(result.symbol);
        merged.push(result);
      }
    }

    return merged.slice(0, 10);
  }, { fallback: localMatches.length > 0 ? localMatches : [] });
}

export async function getStockQuote(symbol: string): Promise<StockQuote> {
  const normalizedSymbol = symbol.toUpperCase().trim();
  const cacheKey = `quote:${normalizedSymbol}`;
  const cached = getCached<StockQuote>(cacheKey);
  if (cached) return cached;

  try {
    const quoteData = await fetchFinnhub("/quote", { symbol: normalizedSymbol });

    if (!quoteData || quoteData.c === 0 || quoteData.c === undefined) {
      const staleQuote = getStaleCached<StockQuote>(cacheKey);
      if (staleQuote) return staleQuote;
      throw new Error(`No quote data found for ${normalizedSymbol}`);
    }

    let companyName = normalizedSymbol;
    let marketCap = 0;
    let peRatio = 0;
    let week52High = quoteData.h || 0;
    let week52Low = quoteData.l || 0;

    const profileCacheKey = `profile:${normalizedSymbol}`;
    let profile = getCached<any>(profileCacheKey) || getStaleCached<any>(profileCacheKey);
    
    if (!profile) {
      try {
        profile = await fetchFinnhub("/stock/profile2", { symbol: normalizedSymbol });
        if (profile && profile.name) {
          setCache(profileCacheKey, profile);
        }
      } catch (e) {
        console.warn("Profile fetch failed:", e);
      }
    }

    if (profile && profile.name) {
      companyName = profile.name;
      marketCap = (profile.marketCapitalization || 0) * 1000000;
    }

    const metricsCacheKey = `metrics:${normalizedSymbol}`;
    let metrics = getCached<any>(metricsCacheKey) || getStaleCached<any>(metricsCacheKey);
    
    if (!metrics) {
      try {
        const metricsData = await fetchFinnhub("/stock/metric", { symbol: normalizedSymbol, metric: "all" });
        metrics = metricsData?.metric || {};
        if (Object.keys(metrics).length > 0) {
          setCache(metricsCacheKey, metrics);
        }
      } catch (e) {
        console.warn("Metrics fetch failed:", e);
      }
    }

    if (metrics) {
      peRatio = metrics.peAnnual || metrics.peBasicExclExtraTTM || 0;
      week52High = metrics["52WeekHigh"] || quoteData.h || 0;
      week52Low = metrics["52WeekLow"] || quoteData.l || 0;
    }

    const result: StockQuote = {
      symbol: normalizedSymbol,
      companyName,
      currentPrice: parseFloat((quoteData.c || 0).toFixed(2)),
      change: parseFloat((quoteData.d || 0).toFixed(2)),
      changePercent: parseFloat((quoteData.dp || 0).toFixed(2)),
      high: parseFloat((quoteData.h || 0).toFixed(2)),
      low: parseFloat((quoteData.l || 0).toFixed(2)),
      open: parseFloat((quoteData.o || 0).toFixed(2)),
      previousClose: parseFloat((quoteData.pc || 0).toFixed(2)),
      volume: 0,
      marketCap,
      peRatio: parseFloat(peRatio.toFixed(2)),
      week52High: parseFloat(week52High.toFixed(2)),
      week52Low: parseFloat(week52Low.toFixed(2)),
    };

    setCache(cacheKey, result);
    return result;
  } catch (error: any) {
    console.error("Quote fetch error:", error);
    const staleQuote = getStaleCached<StockQuote>(cacheKey);
    if (staleQuote) return staleQuote;
    throw error;
  }
}

async function analyzeNewsSentiment(articles: NewsArticle[]): Promise<NewsArticle[]> {
  if (articles.length === 0) return articles;

  try {
    const headlines = articles.map((a, i) => `${i}: ${a.title}`).join("\n");

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a financial news sentiment analyzer. Classify each headline as positive, negative, or neutral for stock investors. Respond with ONLY valid JSON.",
        },
        {
          role: "user",
          content: `Analyze the sentiment of each news headline for stock market impact. Return a JSON object with a "results" key containing an array where each element has "index" (number), "sentiment" ("positive", "negative", or "neutral"), and "score" (number from -1.0 to 1.0 where -1 is very bearish and 1 is very bullish).

Headlines:
${headlines}`,
        },
      ],
      max_completion_tokens: 512,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      console.warn("No content from sentiment analysis");
      return articles;
    }

    const parsed = JSON.parse(content);
    const results: { index: number; sentiment: string; score: number }[] = parsed.results || parsed.sentiments || parsed.analysis || parsed;

    if (!Array.isArray(results)) {
      console.warn("Sentiment results not an array:", typeof results);
      return articles;
    }

    const scoredArticles = articles.map((article, i) => {
      const match = results.find(r => r.index === i);
      if (!match) return article;
      const s = match.sentiment?.toLowerCase();
      const validSentiment = (s === "positive" || s === "negative" || s === "neutral") ? s : article.sentiment;
      return {
        ...article,
        sentiment: validSentiment as "positive" | "negative" | "neutral",
        sentimentScore: typeof match.score === "number" ? parseFloat(match.score.toFixed(2)) : 0,
      };
    });

    return scoredArticles;
  } catch (error) {
    console.warn("News sentiment analysis failed, using neutral defaults:", error);
    return articles;
  }
}

export async function getStockNews(symbol: string): Promise<NewsArticle[]> {
  const normalizedSymbol = symbol.toUpperCase().trim();
  const cacheKey = `news:${normalizedSymbol}`;

  return withCache(cacheKey, async () => {
    const now = new Date();
    const from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const toStr = now.toISOString().split("T")[0];
    const fromStr = from.toISOString().split("T")[0];

    const data = await fetchFinnhub("/company-news", {
      symbol: normalizedSymbol,
      from: fromStr,
      to: toStr,
    });

    const rawArticles = (data || []).slice(0, 6).map((item: any, index: number) => ({
      id: `news-${normalizedSymbol}-${item.id || index}`,
      title: item.headline || "No title",
      summary: (item.summary || "").slice(0, 300),
      source: item.source || "Unknown",
      url: item.url || "",
      publishedAt: item.datetime
        ? new Date(item.datetime * 1000).toISOString()
        : new Date().toISOString(),
      sentiment: "neutral" as const,
      sentimentScore: 0,
    }));

    return analyzeNewsSentiment(rawArticles);
  }, { fallback: [] });
}

export interface GlobalNewsArticle {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  category: string;
}

export async function getGlobalNews(): Promise<GlobalNewsArticle[]> {
  return withCache("global_news", async () => {
    const data = await fetchFinnhub("/news", { category: "general" });
    return (data || []).slice(0, 15).map((item: any) => ({
      title: item.headline || "No title",
      source: item.source || "Unknown",
      url: item.url || "",
      publishedAt: item.datetime
        ? new Date(item.datetime * 1000).toISOString()
        : new Date().toISOString(),
      category: item.category || "general",
    }));
  }, { fallback: [], ttl: 15 * 60 * 1000 });
}

export async function getEarningsData(symbol: string): Promise<EarningsData> {
  const normalizedSymbol = symbol.toUpperCase().trim();
  const cacheKey = `earnings:${normalizedSymbol}`;

  return withCache(cacheKey, async () => {
    const data = await fetchFinnhub("/stock/earnings", {
      symbol: normalizedSymbol,
      limit: "8",
    });

    const earnings = (data || []).map((e: any) => ({
      fiscalDateEnding: e.period || "",
      reportedDate: e.period,
      reportedEPS: e.actual !== undefined ? e.actual : null,
      estimatedEPS: e.estimate !== undefined ? e.estimate : null,
      surprise: e.surprise !== undefined ? e.surprise : null,
      surprisePercentage: e.surprisePercent !== undefined ? e.surprisePercent : null,
    }));

    const now = new Date();
    let nextEarningsDate: string | undefined;
    
    try {
      const calendarData = await fetchFinnhub("/calendar/earnings", {
        symbol: normalizedSymbol,
      });
      const upcoming = calendarData?.earningsCalendar?.[0];
      if (upcoming && upcoming.date) {
        const upcomingDate = new Date(upcoming.date);
        if (upcomingDate > now) {
          nextEarningsDate = upcoming.date;
        }
      }
    } catch (e) {
      console.warn("Earnings calendar fetch failed:", e);
    }

    return {
      symbol: normalizedSymbol,
      earnings,
      nextEarningsDate,
    };
  }, {
    useStaleOnError: true,
    fallback: { symbol: normalizedSymbol, earnings: [], nextEarningsDate: undefined },
  });
}

export async function getDividendData(symbol: string): Promise<DividendData> {
  const normalizedSymbol = symbol.toUpperCase().trim();
  const cacheKey = `dividend:${normalizedSymbol}`;

  return withCache(cacheKey, async () => {
    let dividendYield: number | null = null;
    let annualDividend: number | null = null;
    let exDividendDate: string | undefined;
    let dividendHistory: { exDate: string; payDate?: string; amount: number }[] = [];

    const metricsCacheKey = `metrics:${normalizedSymbol}`;
    let metrics = getCached<any>(metricsCacheKey) || getStaleCached<any>(metricsCacheKey);

    if (!metrics) {
      const metricsData = await fetchFinnhub("/stock/metric", { symbol: normalizedSymbol, metric: "all" });
      metrics = metricsData?.metric || {};
      if (Object.keys(metrics).length > 0) {
        setCache(metricsCacheKey, metrics);
      }
    }

    if (metrics) {
      dividendYield = metrics.dividendYieldIndicatedAnnual || metrics.currentDividendYieldTTM || null;
      annualDividend = metrics.dividendPerShareAnnual || null;
    }

    if (metrics) {
      const dividendPayDateStr = metrics.dividendPayDate;
      const exDividendDateStr = metrics.exDividendDate;
      if (exDividendDateStr) {
        exDividendDate = exDividendDateStr;
      }

      if (annualDividend && annualDividend > 0) {
        const quarterlyAmount = parseFloat((annualDividend / 4).toFixed(4));
        const now = new Date();
        for (let i = 0; i < 4; i++) {
          const pastDate = new Date(now);
          pastDate.setMonth(pastDate.getMonth() - (i * 3));
          dividendHistory.push({
            exDate: pastDate.toISOString().split("T")[0],
            payDate: dividendPayDateStr,
            amount: quarterlyAmount,
          });
        }
      }
    }

    return {
      symbol: normalizedSymbol,
      dividendYield,
      annualDividend,
      exDividendDate,
      dividendHistory,
    };
  }, { useStaleOnError: true });
}

export async function getPeerComparison(symbol: string): Promise<{
  symbol: string; companyName: string; currentPrice: number; change: number; changePercent: number;
  peRatio: number | null; marketCap: number | null; dividendYield: number | null;
  week52High: number | null; week52Low: number | null;
}[]> {
  const normalizedSymbol = symbol.toUpperCase().trim();
  const cacheKey = `peers:${normalizedSymbol}`;

  return withCache(cacheKey, async () => {
    const peersData = await fetchFinnhub("/stock/peers", { symbol: normalizedSymbol });
    const peers: string[] = (peersData || [])
      .filter((p: string) => p !== normalizedSymbol)
      .slice(0, 5);

    if (peers.length === 0) return [];

    const [quoteResults, metricResults] = await Promise.all([
      Promise.allSettled(peers.map((p) => getStockQuote(p))),
      Promise.allSettled(peers.map((p) => fetchFinnhub("/stock/metric", { symbol: p, metric: "all" }))),
    ]);

    const result = peers
      .map((peer, i) => {
        const quoteResult = quoteResults[i];
        if (quoteResult.status !== "fulfilled") return null;
        const quote = quoteResult.value;

        const metricResult = metricResults[i];
        const metrics = metricResult.status === "fulfilled" ? metricResult.value?.metric || {} : {};

        return {
          symbol: peer,
          companyName: quote.companyName,
          currentPrice: quote.currentPrice,
          change: quote.change,
          changePercent: quote.changePercent,
          peRatio: metrics.peAnnual || metrics.peBasicExclExtraTTM || null,
          marketCap: quote.marketCap ? quote.marketCap : null,
          dividendYield: metrics.dividendYieldIndicatedAnnual || metrics.currentDividendYieldTTM || null,
          week52High: metrics["52WeekHigh"] || quote.week52High || null,
          week52Low: metrics["52WeekLow"] || quote.week52Low || null,
        };
      })
      .filter(Boolean) as any[];

    return result;
  }, { useStaleOnError: true });
}

export interface EnhancedMetrics {
  forwardPE: number | null;
  priceToSales: number | null;
  priceToBook: number | null;
  beta: number | null;
  epsGrowth: number | null;
  revenueGrowthQuarterlyYoy: number | null;
  debtToEquity: number | null;
  freeCashFlowYield: number | null;
  dividendYield: number | null;
  roe: number | null;
  pegRatio: number | null;
}

const EMPTY_METRICS: EnhancedMetrics = {
  forwardPE: null, priceToSales: null, priceToBook: null, beta: null,
  epsGrowth: null, revenueGrowthQuarterlyYoy: null, debtToEquity: null,
  freeCashFlowYield: null, dividendYield: null, roe: null, pegRatio: null,
};

export async function getEnhancedMetrics(symbol: string): Promise<EnhancedMetrics> {
  const normalizedSymbol = symbol.toUpperCase().trim();
  const cacheKey = `enhanced_metrics:${normalizedSymbol}`;

  return withCache(cacheKey, async () => {
    const metricsCacheKey = `metrics:${normalizedSymbol}`;
    let metrics = getCached<any>(metricsCacheKey) || getStaleCached<any>(metricsCacheKey);

    if (!metrics) {
      const metricsData = await fetchFinnhub("/stock/metric", { symbol: normalizedSymbol, metric: "all" });
      metrics = metricsData?.metric || {};
      if (Object.keys(metrics).length > 0) {
        setCache(metricsCacheKey, metrics);
      }
    }

    const pe = metrics.peTTM || metrics.peAnnual || null;
    const epsGrowth = metrics.epsGrowthTTMYoy || metrics.epsGrowth5Y || null;
    let pegRatio: number | null = null;
    if (pe && pe > 0 && epsGrowth && epsGrowth > 0) {
      pegRatio = parseFloat((pe / epsGrowth).toFixed(2));
    }

    return {
      forwardPE: pe,
      priceToSales: metrics.psTTM || metrics.psAnnual || null,
      priceToBook: metrics.pbQuarterly || metrics.pbAnnual || null,
      beta: metrics.beta || null,
      epsGrowth,
      revenueGrowthQuarterlyYoy: metrics.revenueGrowthQuarterlyYoy || null,
      debtToEquity: metrics.totalDebtToEquityQuarterly || metrics.totalDebtToEquityAnnual || null,
      freeCashFlowYield: metrics.freeCashFlowYieldTTM || null,
      dividendYield: metrics.dividendYieldIndicatedAnnual || null,
      roe: metrics.roeTTM || metrics.roeRfy || null,
      pegRatio,
    };
  }, { useStaleOnError: true, fallback: EMPTY_METRICS });
}

export interface TrendingRecommendation {
  ticker: string;
  companyName: string;
  reason: string;
  source: string;
  category: "influencer" | "insider" | "momentum" | "social";
}

export async function getTrendingRecommendations(): Promise<TrendingRecommendation[]> {
  const cacheKey = "trending:recommendations";

  return withCache(cacheKey, async () => {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a financial markets expert who tracks what top traders, hedge fund managers, and financial influencers are currently discussing and recommending. You have deep knowledge of current market trends, social media sentiment (FinTwit, Reddit WallStreetBets, YouTube finance channels), and recent institutional moves.

Return ONLY a valid JSON array of 6-8 stock recommendations that traders and influencers are currently talking about. Each object must have:
- "ticker": the stock symbol (US-listed only, no OTC)
- "companyName": full company name
- "reason": 1-2 sentence explanation of why traders/influencers are interested (mention specific catalysts, trends, or notable endorsements)
- "source": where the buzz is coming from (e.g., "FinTwit", "Reddit WallStreetBets", "Hedge Fund Activity", "YouTube Finance", "Institutional Buys", "Options Flow")
- "category": one of "influencer", "insider", "momentum", "social"

Focus on stocks with REAL current buzz - not just large caps. Include a mix of:
- Stocks trending on social media / finance communities
- Stocks with notable insider buying or institutional accumulation
- Momentum plays that traders are actively discussing
- Stocks endorsed by well-known finance influencers or hedge fund managers

Do NOT include basic index ETFs (SPY, QQQ). Focus on individual stocks.`,
        },
        {
          role: "user",
          content: "What stocks are traders and financial influencers currently most excited about? Give me the latest trending picks.",
        },
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) return [];

    const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    let parsed: any;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      console.error("Failed to parse trending recommendations JSON:", jsonStr.substring(0, 200));
      return [];
    }
    const recommendations: TrendingRecommendation[] = (Array.isArray(parsed) ? parsed : parsed.recommendations || [])
      .filter((r: any) => r.ticker && r.companyName && r.reason && r.source && r.category)
      .slice(0, 8);

    const verified: TrendingRecommendation[] = [];
    for (const rec of recommendations) {
      try {
        const quote = await getStockQuote(rec.ticker);
        if (quote && quote.currentPrice > 0) {
          verified.push({
            ...rec,
            companyName: quote.companyName || rec.companyName,
          });
        }
      } catch {
        verified.push(rec);
      }
      if (verified.length >= 6) break;
    }

    return verified;
  }, { useStaleOnError: true, fallback: [] });
}
