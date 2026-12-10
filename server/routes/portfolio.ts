import { Router } from "express";
import { z } from "zod";
import { getStockQuote, getCached, setCache } from "../services/stockData";
import { storage } from "../storage";
import { currentUserId } from "../auth";
import { addPositionRequestSchema, insertInvestorProfileSchema } from "@shared/schema";
import { generateFullAnalysis, generateTechInsights, generateRebalanceSuggestions } from "../services/portfolioAnalysis";

const aiRateLimiter = new Map<string, number>();
const AI_RATE_LIMIT_MS = 30000;

function checkAiRateLimit(endpoint: string): boolean {
  const last = aiRateLimiter.get(endpoint);
  if (last && Date.now() - last < AI_RATE_LIMIT_MS) return false;
  aiRateLimiter.set(endpoint, Date.now());
  return true;
}

export function registerPortfolioRoutes(): Router {
  const router = Router();

  router.get("/api/portfolio", async (req, res) => {
    try {
      const positions = await storage.getPositions(currentUserId(req));
      res.json(positions);
    } catch (error) {
      console.error("Portfolio fetch error:", error);
      res.status(500).json({ error: "Failed to fetch portfolio" });
    }
  });

  router.post("/api/portfolio", async (req, res) => {
    try {
      const parseResult = addPositionRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid request", details: parseResult.error.issues });
      }

      const { ticker, companyName, shares, purchasePrice, purchaseDate } = parseResult.data;
      
      const quote = await getStockQuote(ticker);
      const currentPrice = quote.currentPrice;

      const position = await storage.addPosition(currentUserId(req), {
        ticker: ticker.toUpperCase(),
        companyName,
        shares,
        purchasePrice,
        currentPrice,
        purchaseDate,
      });

      res.status(201).json(position);
    } catch (error) {
      console.error("Add position error:", error);
      res.status(500).json({ error: "Failed to add position" });
    }
  });

  router.post("/api/portfolio/import-csv", async (req, res) => {
    try {
      const { rows } = req.body;
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(400).json({ error: "No valid rows provided" });
      }
      if (rows.length > 50) {
        return res.status(400).json({ error: "Maximum 50 positions per import" });
      }

      const results: { ticker: string; status: string; error?: string }[] = [];

      for (const row of rows) {
        const ticker = (row.ticker || row.symbol || "").toString().toUpperCase().trim();
        const shares = parseFloat(row.shares || row.quantity || "0");
        const purchasePrice = parseFloat(row.purchasePrice || row.avgCost || row.costBasis || "0");
        const companyName = (row.companyName || row.company || row.name || ticker).toString().trim();
        const purchaseDate = row.purchaseDate || row.date || undefined;

        if (!ticker || shares <= 0 || purchasePrice <= 0) {
          results.push({ ticker: ticker || "unknown", status: "skipped", error: "Missing ticker, shares, or price" });
          continue;
        }

        try {
          let currentPrice = purchasePrice;
          try {
            const quote = await getStockQuote(ticker);
            currentPrice = quote.currentPrice;
          } catch {
            currentPrice = purchasePrice;
          }

          await storage.addPosition(currentUserId(req), {
            ticker,
            companyName,
            shares,
            purchasePrice,
            currentPrice,
            purchaseDate: purchaseDate ? String(purchaseDate) : undefined,
          });
          results.push({ ticker, status: "imported" });
        } catch (err: any) {
          results.push({ ticker, status: "failed", error: err?.message || "Unknown error" });
        }
      }

      const imported = results.filter(r => r.status === "imported").length;
      const skipped = results.filter(r => r.status === "skipped").length;
      const failed = results.filter(r => r.status === "failed").length;

      res.json({ imported, skipped, failed, results });
    } catch (error) {
      console.error("CSV import error:", error);
      res.status(500).json({ error: "Failed to import CSV" });
    }
  });

  router.delete("/api/portfolio/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.removePosition(currentUserId(req), id);
      res.status(204).send();
    } catch (error) {
      console.error("Remove position error:", error);
      res.status(500).json({ error: "Failed to remove position" });
    }
  });

  const updatePositionSchema = z.object({
    shares: z.number().positive().optional(),
    purchasePrice: z.number().positive().optional(),
    currentPrice: z.number().nonnegative().optional(),
    purchaseDate: z.string().optional(),
  });

  router.patch("/api/portfolio/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const parseResult = updatePositionSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid request", details: parseResult.error.issues });
      }
      const position = await storage.updatePosition(currentUserId(req), id, parseResult.data);
      if (!position) {
        return res.status(404).json({ error: "Position not found" });
      }
      res.json(position);
    } catch (error) {
      console.error("Update position error:", error);
      res.status(500).json({ error: "Failed to update position" });
    }
  });

  router.get("/api/investor-profile", async (req, res) => {
    try {
      const profile = await storage.getInvestorProfile(currentUserId(req));
      res.json(profile || {
        riskTolerance: "moderate",
        investmentHorizon: "medium",
        ageBracket: "29",
        taxBracket: "22",
        goals: "growth",
      });
    } catch (error) {
      console.error("Get investor profile error:", error);
      res.status(500).json({ error: "Failed to get investor profile" });
    }
  });

  router.put("/api/investor-profile", async (req, res) => {
    try {
      const parsed = insertInvestorProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid profile data", details: parsed.error.errors });
      }
      const profile = await storage.upsertInvestorProfile(currentUserId(req), parsed.data);
      res.json(profile);
    } catch (error) {
      console.error("Update investor profile error:", error);
      res.status(500).json({ error: "Failed to update investor profile" });
    }
  });

  router.get("/api/portfolio/snapshots", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 90;
      const snapshots = await storage.getPortfolioSnapshots(currentUserId(req), limit);
      res.json(snapshots);
    } catch (error) {
      console.error("Snapshot fetch error:", error);
      res.status(500).json({ error: "Failed to fetch snapshots" });
    }
  });

  router.post("/api/portfolio/snapshot", async (req, res) => {
    try {
      const positions = await storage.getPositions(currentUserId(req));
      if (positions.length === 0) {
        return res.status(400).json({ error: "No positions to snapshot" });
      }

      const staleSymbols: string[] = [];
      const positionData = await Promise.all(
        positions.map(async (pos) => {
          let currentPrice = pos.currentPrice;
          try {
            const quote = await getStockQuote(pos.ticker);
            currentPrice = quote.currentPrice;
          } catch {
            staleSymbols.push(pos.ticker);
          }
          return { ...pos, currentPrice };
        })
      );
      if (staleSymbols.length > 0) {
        console.warn(`Snapshot: used stale prices for ${staleSymbols.join(", ")}`);
      }

      const totalValue = positionData.reduce((sum, p) => sum + p.shares * p.currentPrice, 0);
      const totalCostBasis = positionData.reduce((sum, p) => sum + p.shares * p.purchasePrice, 0);
      const totalGain = totalValue - totalCostBasis;

      const snapshotDate = new Date().toISOString().split("T")[0];
      await storage.savePortfolioSnapshot(currentUserId(req), {
        totalValue,
        totalCostBasis,
        totalGain,
        positionCount: positions.length,
        positionsData: JSON.stringify(positionData.map(p => ({
          ticker: p.ticker, shares: p.shares, currentPrice: p.currentPrice, purchasePrice: p.purchasePrice,
        }))),
        snapshotDate,
      });

      res.json({ snapshotDate, totalValue, totalCostBasis, totalGain, positionCount: positions.length, stalePrices: staleSymbols });
    } catch (error) {
      console.error("Create snapshot error:", error);
      res.status(500).json({ error: "Failed to create snapshot" });
    }
  });

  router.get("/api/portfolio/analyze", async (req, res) => {
    try {
      const cached = await storage.getCachedPortfolioAnalysis(currentUserId(req), 30);
      if (cached) {
        return res.json(cached);
      }
      return res.status(404).json({ error: "No cached analysis available" });
    } catch (error) {
      return res.status(500).json({ error: "Failed to fetch cached analysis" });
    }
  });

  router.post("/api/portfolio/analyze", async (req, res) => {
    if (!checkAiRateLimit(`portfolio-analyze:${currentUserId(req)}`)) {
      return res.status(429).json({ error: "Please wait at least 30 seconds between analyses.", retryAfter: 30 });
    }

    try {
      const positions = await storage.getPositions(currentUserId(req));
      if (positions.length === 0) {
        return res.status(400).json({ error: "No positions in portfolio to analyze" });
      }

      const profile = await storage.getInvestorProfile(currentUserId(req));
      const investorCtx = profile || {
        riskTolerance: "moderate",
        investmentHorizon: "medium",
        ageBracket: "29",
        taxBracket: "22",
        goals: "growth",
      };

      const { stockDataForPrompt, ...result } = await generateFullAnalysis(positions, investorCtx);

      await storage.saveCachedPortfolioAnalysis(currentUserId(req), result);

      const snapshotDate = new Date().toISOString().split("T")[0];
      storage.savePortfolioSnapshot(currentUserId(req), {
        totalValue: result.portfolio.totalValue,
        totalCostBasis: result.portfolio.totalCostBasis,
        totalGain: result.portfolio.totalGain,
        positionCount: positions.length,
        positionsData: JSON.stringify(stockDataForPrompt.map(s => ({
          ticker: s.symbol, shares: s.shares, currentPrice: s.currentPrice, purchasePrice: s.purchasePrice,
        }))),
        snapshotDate,
      }).catch(err => console.warn("Snapshot save failed:", err));

      res.json(result);
    } catch (error: any) {
      console.error("Portfolio analysis error:", error);
      const message = error?.message || "Failed to analyze portfolio";
      if (message.includes("Rate limit") || message.includes("rate limit")) {
        return res.status(429).json({ error: "API rate limit reached. Please try again in a moment.", retryAfter: 15 });
      }
      res.status(500).json({ error: message });
    }
  });

  router.post("/api/portfolio/tech-insights", async (req, res) => {
    if (!checkAiRateLimit(`tech-insights:${currentUserId(req)}`)) {
      return res.status(429).json({ error: "Please wait at least 30 seconds between analyses.", retryAfter: 30 });
    }

    try {
      const positions = await storage.getPositions(currentUserId(req));
      if (positions.length === 0) {
        return res.status(400).json({ error: "No positions in portfolio to analyze" });
      }

      const result = await generateTechInsights(positions);
      if (!result) {
        return res.status(500).json({ error: "Failed to generate tech insider analysis. Please try again." });
      }

      res.json(result);
    } catch (error: any) {
      console.error("Tech insights error:", error);
      const message = error?.message || "Failed to generate tech insights";
      if (message.includes("Rate limit") || message.includes("rate limit")) {
        return res.status(429).json({ error: "API rate limit reached. Please try again in a moment.", retryAfter: 15 });
      }
      res.status(500).json({ error: message });
    }
  });

  router.post("/api/portfolio/rebalance", async (req, res) => {
    const cacheKey = `rebalance-suggestions:${currentUserId(req)}`;
    const cached = getCached<any>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    if (!checkAiRateLimit(`portfolio-rebalance:${currentUserId(req)}`)) {
      return res.status(429).json({ error: "Please wait at least 30 seconds between rebalancing requests.", retryAfter: 30 });
    }

    try {
      const positions = await storage.getPositions(currentUserId(req));
      if (positions.length === 0) {
        return res.status(400).json({ error: "No positions in portfolio to rebalance" });
      }

      const profile = await storage.getInvestorProfile(currentUserId(req));
      const investorCtx = profile || {
        riskTolerance: "moderate",
        investmentHorizon: "medium",
        ageBracket: "29",
        taxBracket: "22",
        goals: "growth",
      };

      const result = await generateRebalanceSuggestions(positions, investorCtx);
      setCache(cacheKey, result);
      res.json(result);
    } catch (error: any) {
      console.error("Rebalance suggestions error:", error);
      res.json({
        suggestions: [],
        summary: "Unable to generate rebalancing suggestions. Please try again later.",
        targetAllocations: {},
      });
    }
  });

  return router;
}
