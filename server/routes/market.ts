import { Router } from "express";
import { getMarketOverview, getSectorPerformance, getMarketMovers, getGlobalNews } from "../services/stockData";

export function registerMarketRoutes(): Router {
  const router = Router();

  router.get("/api/market/overview", async (req, res) => {
    try {
      const overview = await getMarketOverview();
      res.json(overview);
    } catch (error: any) {
      console.error("Market overview error:", error);
      const message = error?.message || "Failed to get market overview";
      if (message.includes("Rate limit") || message.includes("rate limit")) {
        return res.status(429).json({ error: "API rate limit reached. Please try again in a moment.", retryAfter: 10 });
      }
      res.status(500).json({ error: message });
    }
  });

  router.get("/api/market/sectors", async (req, res) => {
    try {
      const sectors = await getSectorPerformance();
      res.json(sectors);
    } catch (error: any) {
      console.error("Sector performance error:", error);
      const message = error?.message || "Failed to get sector performance";
      if (message.includes("Rate limit") || message.includes("rate limit")) {
        return res.status(429).json({ error: "API rate limit reached. Please try again in a moment.", retryAfter: 10 });
      }
      res.status(500).json({ error: message });
    }
  });

  router.get("/api/market/movers", async (req, res) => {
    try {
      const movers = await getMarketMovers();
      res.json(movers);
    } catch (error: any) {
      console.error("Market movers error:", error);
      const message = error?.message || "Failed to get market movers";
      if (message.includes("Rate limit") || message.includes("rate limit")) {
        return res.status(429).json({ error: "API rate limit reached. Please try again in a moment.", retryAfter: 10 });
      }
      res.status(500).json({ error: message });
    }
  });

  router.get("/api/market/news", async (req, res) => {
    try {
      const news = await getGlobalNews();
      res.json(news);
    } catch (error: any) {
      console.error("Global news error:", error);
      res.status(500).json({ error: error?.message || "Failed to get global news" });
    }
  });

  return router;
}
