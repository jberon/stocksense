import { Router } from "express";
import { searchStocks, getStockQuote, getStockNews, getStockHistory, getEarningsData, getDividendData, calculateSMA, calculateEMA, calculateRSI, getPeerComparison, getTrendingRecommendations, type TimeRange } from "../services/stockData";
import { generateStockAnalysis } from "../services/aiAnalysis";
import { storage } from "../storage";
import { currentUserId } from "../auth";
import { analyzeRequestSchema } from "@shared/schema";

const stockAnalysisLimiter = new Map<string, number>();

export function registerStockRoutes(): Router {
  const router = Router();

  router.get("/api/stocks/search", async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.status(400).json({ error: "Query parameter 'q' is required" });
      }
      const results = await searchStocks(query);
      res.json(results);
    } catch (error) {
      console.error("Search error:", error);
      res.status(500).json({ error: "Failed to search stocks" });
    }
  });

  router.get("/api/stocks/quote/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      if (!symbol || symbol.length > 10) {
        return res.status(400).json({ error: "Invalid symbol" });
      }
      const quote = await getStockQuote(symbol);
      res.json(quote);
    } catch (error: any) {
      console.error("Quote error:", error);
      const message = error?.message || "Failed to get stock quote";
      if (message.includes("Rate limit") || message.includes("rate limit")) {
        return res.status(429).json({ error: "API rate limit reached. Please try again in a moment.", retryAfter: 10 });
      }
      res.status(500).json({ error: message });
    }
  });

  router.get("/api/stocks/news/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      if (!symbol || symbol.length > 10) {
        return res.status(400).json({ error: "Invalid symbol" });
      }
      const news = await getStockNews(symbol);
      res.json(news);
    } catch (error) {
      console.error("News error:", error);
      res.status(500).json({ error: "Failed to get stock news" });
    }
  });

  router.get("/api/stocks/history/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      const range = (req.query.range as TimeRange) || "1M";
      const indicators = req.query.indicators === "true";
      
      if (!symbol || symbol.length > 10) {
        return res.status(400).json({ error: "Invalid symbol" });
      }
      
      const validRanges = ["1M", "3M", "6M", "1Y", "5Y", "MAX"];
      if (!validRanges.includes(range)) {
        return res.status(400).json({ error: "Invalid time range" });
      }
      
      const history = await getStockHistory(symbol, range);
      
      if (indicators && history.length > 0) {
        const sma20 = calculateSMA(history, 20);
        const sma50 = calculateSMA(history, 50);
        const ema20 = calculateEMA(history, 20);
        const rsi = calculateRSI(history, 14);
        
        const enrichedHistory = history.map((point, i) => ({
          ...point,
          sma20: sma20[i],
          sma50: sma50[i],
          ema20: ema20[i],
          rsi: rsi[i],
        }));
        
        return res.json(enrichedHistory);
      }
      
      res.json(history);
    } catch (error: any) {
      console.error("History error:", error);
      const message = error?.message || "Failed to get price history";
      if (message.includes("Rate limit") || message.includes("rate limit")) {
        return res.status(429).json({ error: "API rate limit reached. Please try again in a moment.", retryAfter: 10 });
      }
      res.status(500).json({ error: message });
    }
  });

  router.get("/api/stocks/earnings/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      if (!symbol || symbol.length > 10) {
        return res.status(400).json({ error: "Invalid symbol" });
      }
      const earnings = await getEarningsData(symbol);
      res.json(earnings);
    } catch (error: any) {
      console.error("Earnings error:", error);
      const message = error?.message || "Failed to get earnings data";
      if (message.includes("Rate limit") || message.includes("rate limit")) {
        return res.status(429).json({ error: message, retryAfter: 60 });
      }
      res.status(500).json({ error: message });
    }
  });

  router.get("/api/stocks/dividends/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      if (!symbol || symbol.length > 10) {
        return res.status(400).json({ error: "Invalid symbol" });
      }
      const dividends = await getDividendData(symbol);
      res.json(dividends);
    } catch (error: any) {
      console.error("Dividends error:", error);
      const message = error?.message || "Failed to get dividend data";
      if (message.includes("Rate limit") || message.includes("rate limit")) {
        return res.status(429).json({ error: message, retryAfter: 60 });
      }
      res.status(500).json({ error: message });
    }
  });

  router.post("/api/stocks/analyze", async (req, res) => {
    const lastCall = stockAnalysisLimiter.get("analyze");
    if (lastCall && Date.now() - lastCall < 15000) {
      return res.status(429).json({ error: "Please wait at least 15 seconds between analyses.", retryAfter: 15 });
    }
    stockAnalysisLimiter.set("analyze", Date.now());

    try {
      const parseResult = analyzeRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid request", details: parseResult.error.issues });
      }

      const { symbol } = parseResult.data;
      
      let quote = null;
      let news: any[] = [];
      
      try {
        quote = await getStockQuote(symbol);
      } catch (quoteError: any) {
        console.warn("Quote fetch failed for analysis:", quoteError?.message);
      }
      
      try {
        news = await getStockNews(symbol);
      } catch (newsError: any) {
        console.warn("News fetch failed for analysis:", newsError?.message);
      }

      if (!quote) {
        return res.status(429).json({ 
          error: "Unable to fetch stock data for analysis. Please try again in a moment.",
          retryAfter: 10
        });
      }

      const analysis = await generateStockAnalysis(quote, news);

      try {
        await storage.saveAnalysis(currentUserId(req), 
          symbol,
          quote.companyName,
          analysis,
          quote.currentPrice
        );
      } catch (saveErr) {
        console.warn("Failed to save analysis history:", saveErr);
      }

      res.json(analysis);
    } catch (error: any) {
      console.error("Analysis error:", error);
      const message = error?.message || "Failed to generate analysis";
      if (message.includes("Rate limit") || message.includes("rate limit")) {
        return res.status(429).json({ error: "API rate limit reached. Please try again in a moment.", retryAfter: 10 });
      }
      res.status(500).json({ error: message });
    }
  });

  router.get("/api/stocks/peers/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      if (!symbol || symbol.length > 10) {
        return res.status(400).json({ error: "Invalid symbol" });
      }
      const peers = await getPeerComparison(symbol);
      res.json(peers);
    } catch (error: any) {
      console.error("Peer comparison error:", error);
      const message = error?.message || "Failed to get peer comparison";
      if (message.includes("Rate limit") || message.includes("rate limit")) {
        return res.status(429).json({ error: "API rate limit reached. Please try again in a moment.", retryAfter: 10 });
      }
      res.status(500).json({ error: message });
    }
  });

  router.get("/api/watchlist/recommendations", async (req, res) => {
    try {
      const recommendations = await getTrendingRecommendations();
      res.json(recommendations);
    } catch (error) {
      console.error("Trending recommendations error:", error);
      res.json([]);
    }
  });

  router.get("/api/stocks/insider/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      if (!symbol || symbol.length > 10) {
        return res.status(400).json({ error: "Invalid symbol" });
      }
      const { fetchFinnhub } = await import("../services/finnhubClient");
      const data = await fetchFinnhub("/stock/insider-transactions", { symbol: symbol.toUpperCase() });
      const transactions = (data?.data || []).slice(0, 20).map((t: any) => ({
        name: t.name,
        share: t.share,
        change: t.change,
        transactionDate: t.transactionDate,
        transactionCode: t.transactionCode,
        transactionPrice: t.transactionPrice,
      }));
      res.json(transactions);
    } catch (error) {
      console.error("Insider trading error:", error);
      res.json([]);
    }
  });

  router.get("/api/stocks/earnings-surprises/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      if (!symbol || symbol.length > 10) {
        return res.status(400).json({ error: "Invalid symbol" });
      }
      const { fetchFinnhub } = await import("../services/finnhubClient");
      const data = await fetchFinnhub("/stock/earnings", { symbol: symbol.toUpperCase() });
      const surprises = (data || []).map((e: any) => ({
        period: e.period,
        actual: e.actual,
        estimate: e.estimate,
        surprise: e.surprise,
        surprisePercent: e.surprisePercent,
      }));
      res.json(surprises);
    } catch (error) {
      console.error("Earnings surprise error:", error);
      res.json([]);
    }
  });

  return router;
}
