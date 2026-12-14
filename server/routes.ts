import type { Express } from "express";
import type { Server } from "http";
import { registerStockRoutes } from "./routes/stocks";
import { registerPortfolioRoutes } from "./routes/portfolio";
import { registerMarketRoutes } from "./routes/market";
import { registerWatchlistRoutes } from "./routes/watchlist";
import { registerAlertRoutes } from "./routes/alerts";
import { registerAnalysisRoutes } from "./routes/analysis";
import { registerBudgetRoutes } from "./routes/budget";
import { registerIntelligenceRoutes } from "./routes/intelligence";
import { startAlertChecker } from "./services/alertChecker";
import { setupSessions, registerAuthRoutes, requireAuth } from "./auth";
import { storage } from "./storage";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const removed = await storage.deleteUnownedData();
  if (removed > 0) console.log(`Deleted ${removed} rows of pre-account data`);

  setupSessions(app);
  app.use(registerAuthRoutes());
  // Everything else under /api requires a signed-in user.
  app.use("/api", requireAuth);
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
