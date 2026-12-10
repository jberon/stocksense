import type { Express } from "express";
import type { Server } from "http";
import { Router } from "express";
import { registerStockRoutes } from "./routes/stocks";
import { registerPortfolioRoutes } from "./routes/portfolio";
import { registerMarketRoutes } from "./routes/market";
import { registerWatchlistRoutes } from "./routes/watchlist";
import { registerAlertRoutes } from "./routes/alerts";
import { registerAnalysisRoutes } from "./routes/analysis";
import { registerBudgetRoutes } from "./routes/budget";
import { registerIntelligenceRoutes } from "./routes/intelligence";
import { startAlertChecker } from "./services/alertChecker";

// Comma-separated list of accepted passwords, stored as the APP_PASSWORDS secret.
function getValidPasswords(): string[] {
  return (process.env.APP_PASSWORDS ?? "")
    .split(",")
    .map((p) => p.toLowerCase().trim())
    .filter(Boolean);
}

function registerAuthRoutes() {
  const router = Router();

  router.post("/api/auth/login", (req, res) => {
    const validPasswords = getValidPasswords();
    if (validPasswords.length === 0) {
      console.error("APP_PASSWORDS secret is not set; login is disabled.");
      return res.status(500).json({ error: "Login is not configured" });
    }
    const { password } = req.body;
    if (typeof password === "string" && validPasswords.includes(password.toLowerCase().trim())) {
      return res.json({ success: true });
    }
    return res.status(401).json({ error: "Invalid password" });
  });

  return router;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.use(registerAuthRoutes());
  app.use(registerStockRoutes());
  app.use(registerPortfolioRoutes());
  app.use(registerMarketRoutes());
  app.use(registerWatchlistRoutes());
  app.use(registerAlertRoutes());
  app.use(registerAnalysisRoutes());
  app.use(registerBudgetRoutes());
  app.use(registerIntelligenceRoutes());

  startAlertChecker();

  return httpServer;
}
