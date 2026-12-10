import { Router } from "express";
import { storage } from "../storage";
import { currentUserId } from "../auth";
import { insertBudgetEntrySchema } from "@shared/schema";

function toMonthly(amount: number, frequency: string): number {
  switch (frequency) {
    case "weekly": return amount * 4.33;
    case "biweekly": return amount * 2.17;
    case "yearly": return amount / 12;
    default: return amount;
  }
}

export function registerBudgetRoutes() {
  const router = Router();

  router.get("/api/budget", async (req, res) => {
    try {
      const entries = await storage.getBudgetEntries(currentUserId(req));
      res.json(entries);
    } catch (error) {
      console.error("Get budget entries error:", error);
      res.status(500).json({ error: "Failed to fetch budget entries" });
    }
  });

  router.post("/api/budget", async (req, res) => {
    try {
      const parseResult = insertBudgetEntrySchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid request", details: parseResult.error.issues });
      }
      const entry = await storage.addBudgetEntry(currentUserId(req), parseResult.data);
      res.json(entry);
    } catch (error) {
      console.error("Add budget entry error:", error);
      res.status(500).json({ error: "Failed to add budget entry" });
    }
  });

  router.patch("/api/budget/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });

      const partial = insertBudgetEntrySchema.partial().safeParse(req.body);
      if (!partial.success) {
        return res.status(400).json({ error: "Invalid request", details: partial.error.issues });
      }
      const updated = await storage.updateBudgetEntry(currentUserId(req), id, partial.data);
      if (!updated) return res.status(404).json({ error: "Entry not found" });
      res.json(updated);
    } catch (error) {
      console.error("Update budget entry error:", error);
      res.status(500).json({ error: "Failed to update budget entry" });
    }
  });

  router.delete("/api/budget/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
      await storage.deleteBudgetEntry(currentUserId(req), id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete budget entry error:", error);
      res.status(500).json({ error: "Failed to delete budget entry" });
    }
  });

  router.get("/api/budget/summary", async (req, res) => {
    try {
      const entries = await storage.getBudgetEntries(currentUserId(req));
      const positions = await storage.getPositions(currentUserId(req));

      let monthlyIncome = 0;
      let monthlyExpenses = 0;
      const categoryTotals: Record<string, number> = {};

      for (const entry of entries) {
        const monthly = toMonthly(entry.amount, entry.frequency);
        if (entry.type === "income") {
          monthlyIncome += monthly;
        } else {
          monthlyExpenses += monthly;
          categoryTotals[entry.category] = (categoryTotals[entry.category] || 0) + monthly;
        }
      }

      const monthlyAvailable = monthlyIncome - monthlyExpenses;
      const yearlyAvailable = monthlyAvailable * 12;

      const totalPortfolioValue = positions.reduce((sum, p) => sum + p.shares * p.currentPrice, 0);
      const totalCostBasis = positions.reduce((sum, p) => sum + p.shares * p.purchasePrice, 0);

      res.json({
        monthlyIncome: Math.round(monthlyIncome * 100) / 100,
        monthlyExpenses: Math.round(monthlyExpenses * 100) / 100,
        monthlyAvailable: Math.round(monthlyAvailable * 100) / 100,
        yearlyIncome: Math.round(monthlyIncome * 12 * 100) / 100,
        yearlyExpenses: Math.round(monthlyExpenses * 12 * 100) / 100,
        yearlyAvailable: Math.round(yearlyAvailable * 100) / 100,
        categoryTotals,
        portfolioValue: Math.round(totalPortfolioValue * 100) / 100,
        portfolioCostBasis: Math.round(totalCostBasis * 100) / 100,
      });
    } catch (error) {
      console.error("Budget summary error:", error);
      res.status(500).json({ error: "Failed to calculate budget summary" });
    }
  });

  return router;
}
