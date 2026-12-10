import { Router } from "express";
import { storage } from "../storage";
import { currentUserId } from "../auth";
import { insertWatchlistItemSchema } from "@shared/schema";

export function registerWatchlistRoutes(): Router {
  const router = Router();

  router.get("/api/watchlist", async (req, res) => {
    try {
      const items = await storage.getWatchlist(currentUserId(req));
      res.json(items);
    } catch (error) {
      console.error("Watchlist fetch error:", error);
      res.status(500).json({ error: "Failed to fetch watchlist" });
    }
  });

  router.post("/api/watchlist", async (req, res) => {
    try {
      const parseResult = insertWatchlistItemSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid request", details: parseResult.error.issues });
      }

      const exists = await storage.isInWatchlist(currentUserId(req), parseResult.data.ticker);
      if (exists) {
        return res.status(409).json({ error: "Already in watchlist" });
      }

      const item = await storage.addToWatchlist(currentUserId(req), parseResult.data);
      res.status(201).json(item);
    } catch (error) {
      console.error("Add to watchlist error:", error);
      res.status(500).json({ error: "Failed to add to watchlist" });
    }
  });

  router.delete("/api/watchlist/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
      await storage.removeFromWatchlist(currentUserId(req), id);
      res.status(204).send();
    } catch (error) {
      console.error("Remove from watchlist error:", error);
      res.status(500).json({ error: "Failed to remove from watchlist" });
    }
  });

  return router;
}
