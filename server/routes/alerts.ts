import { Router } from "express";
import { storage } from "../storage";
import { currentUserId } from "../auth";
import { insertPriceAlertSchema } from "@shared/schema";

export function registerAlertRoutes(): Router {
  const router = Router();

  router.get("/api/alerts", async (req, res) => {
    try {
      const alerts = await storage.getAlerts(currentUserId(req));
      res.json(alerts);
    } catch (error) {
      console.error("Alerts fetch error:", error);
      res.status(500).json({ error: "Failed to fetch alerts" });
    }
  });

  router.get("/api/alerts/triggered", async (req, res) => {
    try {
      const triggered = await storage.getTriggeredAlerts(currentUserId(req));
      res.json(triggered);
    } catch (error) {
      console.error("Triggered alerts fetch error:", error);
      res.status(500).json({ error: "Failed to fetch triggered alerts" });
    }
  });

  router.post("/api/alerts", async (req, res) => {
    try {
      const parseResult = insertPriceAlertSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid request", details: parseResult.error.issues });
      }
      const alert = await storage.addAlert(currentUserId(req), parseResult.data);
      res.status(201).json(alert);
    } catch (error) {
      console.error("Add alert error:", error);
      res.status(500).json({ error: "Failed to add alert" });
    }
  });

  router.delete("/api/alerts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
      await storage.removeAlert(currentUserId(req), id);
      res.status(204).send();
    } catch (error) {
      console.error("Remove alert error:", error);
      res.status(500).json({ error: "Failed to remove alert" });
    }
  });

  router.post("/api/alerts/clear-triggered", async (req, res) => {
    try {
      await storage.clearTriggeredAlerts(currentUserId(req));
      res.status(204).send();
    } catch (error) {
      console.error("Clear triggered alerts error:", error);
      res.status(500).json({ error: "Failed to clear triggered alerts" });
    }
  });

  return router;
}
