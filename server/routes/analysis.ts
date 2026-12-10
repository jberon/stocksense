import { Router } from "express";
import { storage } from "../storage";
import { currentUserId } from "../auth";

export function registerAnalysisRoutes(): Router {
  const router = Router();

  router.get("/api/analysis/history/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      if (!symbol || symbol.length > 10) {
        return res.status(400).json({ error: "Invalid symbol" });
      }
      const history = await storage.getAnalysisHistory(currentUserId(req), symbol);
      res.json(history);
    } catch (error) {
      console.error("Analysis history error:", error);
      res.status(500).json({ error: "Failed to fetch analysis history" });
    }
  });

  router.get("/api/analysis/history", async (req, res) => {
    try {
      const history = await storage.getAllAnalysisHistory(currentUserId(req));
      res.json(history);
    } catch (error) {
      console.error("All analysis history error:", error);
      res.status(500).json({ error: "Failed to fetch analysis history" });
    }
  });

  return router;
}
