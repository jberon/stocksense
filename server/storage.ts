import type { StockPosition, InsertStockPosition, WatchlistItem, InsertWatchlistItem, PriceAlert, InsertPriceAlert, AnalysisHistoryEntry, AIAnalysis, InvestorProfile, InsertInvestorProfile, BudgetEntry, InsertBudgetEntry } from "@shared/schema";
import { users, stockPositions, watchlistItems, priceAlerts, analysisHistory, investorProfile, portfolioAnalysisCache, portfolioSnapshots, budgetEntries } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, isNull } from "drizzle-orm";

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

type DbUser = typeof users.$inferSelect;

const LEGACY_TABLES = [stockPositions, investorProfile, watchlistItems, priceAlerts, portfolioAnalysisCache, portfolioSnapshots, analysisHistory, budgetEntries] as const;

// Every per-user method takes the signed-in user's id first and only touches that user's rows.
export interface IStorage {
  getUserByUsername(username: string): Promise<DbUser | undefined>;
  getUser(id: number): Promise<DbUser | undefined>;
  createUser(username: string, passwordHash: string): Promise<DbUser>;
  updateUserPassword(id: number, passwordHash: string): Promise<void>;
  hasUnownedData(): Promise<boolean>;
  claimUnownedData(userId: number): Promise<void>;

  getPositions(userId: number): Promise<StockPosition[]>;
  getPosition(userId: number, id: string): Promise<StockPosition | undefined>;
  addPosition(userId: number, position: InsertStockPosition & { currentPrice: number }): Promise<StockPosition>;
  updatePosition(userId: number, id: string, updates: Partial<StockPosition>): Promise<StockPosition | undefined>;
  removePosition(userId: number, id: string): Promise<void>;

  getWatchlist(userId: number): Promise<WatchlistItem[]>;
  addToWatchlist(userId: number, item: InsertWatchlistItem): Promise<WatchlistItem>;
  removeFromWatchlist(userId: number, id: number): Promise<void>;
  isInWatchlist(userId: number, ticker: string): Promise<boolean>;

  getAlerts(userId: number): Promise<PriceAlert[]>;
  getAllActiveAlerts(): Promise<PriceAlert[]>;
  addAlert(userId: number, alert: InsertPriceAlert): Promise<PriceAlert>;
  removeAlert(userId: number, id: number): Promise<void>;
  triggerAlert(id: number): Promise<void>;
  getTriggeredAlerts(userId: number): Promise<PriceAlert[]>;
  clearTriggeredAlerts(userId: number): Promise<void>;

  saveAnalysis(userId: number, ticker: string, companyName: string, analysis: AIAnalysis, priceAtAnalysis: number | null): Promise<AnalysisHistoryEntry>;
  getAnalysisHistory(userId: number, ticker: string): Promise<AnalysisHistoryEntry[]>;
  getAllAnalysisHistory(userId: number): Promise<AnalysisHistoryEntry[]>;

  getInvestorProfile(userId: number): Promise<InvestorProfile | null>;
  upsertInvestorProfile(userId: number, profile: InsertInvestorProfile): Promise<InvestorProfile>;

  getCachedPortfolioAnalysis(userId: number, maxAgeMinutes?: number): Promise<any | null>;
  saveCachedPortfolioAnalysis(userId: number, data: any): Promise<void>;

  savePortfolioSnapshot(userId: number, snapshot: { totalValue: number; totalCostBasis: number; totalGain: number; positionCount: number; positionsData: string; snapshotDate: string }): Promise<void>;
  getPortfolioSnapshots(userId: number, limit?: number): Promise<any[]>;

  getBudgetEntries(userId: number): Promise<BudgetEntry[]>;
  addBudgetEntry(userId: number, entry: InsertBudgetEntry): Promise<BudgetEntry>;
  updateBudgetEntry(userId: number, id: number, entry: Partial<InsertBudgetEntry>): Promise<BudgetEntry | undefined>;
  deleteBudgetEntry(userId: number, id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUserByUsername(username: string): Promise<DbUser | undefined> {
    const [row] = await db.select().from(users).where(eq(users.username, username.toLowerCase()));
    return row;
  }

  async getUser(id: number): Promise<DbUser | undefined> {
    const [row] = await db.select().from(users).where(eq(users.id, id));
    return row;
  }

  async createUser(username: string, passwordHash: string): Promise<DbUser> {
    const [row] = await db.insert(users).values({ username: username.toLowerCase(), passwordHash }).returning();
    return row;
  }

  async updateUserPassword(id: number, passwordHash: string): Promise<void> {
    await db.update(users).set({ passwordHash }).where(eq(users.id, id));
  }

  async hasUnownedData(): Promise<boolean> {
    for (const table of LEGACY_TABLES) {
      const rows = await db.select({ id: table.id }).from(table).where(isNull(table.userId)).limit(1);
      if (rows.length > 0) return true;
    }
    return false;
  }

  // Assigns rows created before accounts existed to the given user.
  async claimUnownedData(userId: number): Promise<void> {
    await db.transaction(async (tx) => {
      for (const table of LEGACY_TABLES) {
        await tx.update(table).set({ userId }).where(isNull(table.userId));
      }
    });
  }

  private mapPosition(r: any): StockPosition {
    return {
      id: r.id.toString(),
      ticker: r.ticker,
      companyName: r.companyName,
      shares: r.shares,
      purchasePrice: r.purchasePrice,
      currentPrice: r.currentPrice,
      purchaseDate: r.purchaseDate || null,
      addedAt: r.addedAt.toISOString(),
    };
  }

  async getPositions(userId: number): Promise<StockPosition[]> {
    const rows = await db.select().from(stockPositions).where(eq(stockPositions.userId, userId)).orderBy(desc(stockPositions.addedAt));
    return rows.map(r => this.mapPosition(r));
  }

  async getPosition(userId: number, id: string): Promise<StockPosition | undefined> {
    const rows = await db.select().from(stockPositions).where(and(eq(stockPositions.userId, userId), eq(stockPositions.id, parseInt(id))));
    if (rows.length === 0) return undefined;
    return this.mapPosition(rows[0]);
  }

  async addPosition(userId: number, position: InsertStockPosition & { currentPrice: number }): Promise<StockPosition> {
    const [row] = await db.insert(stockPositions).values({
      userId,
      ticker: position.ticker.toUpperCase(),
      companyName: position.companyName,
      shares: position.shares,
      purchasePrice: position.purchasePrice,
      currentPrice: position.currentPrice,
      purchaseDate: position.purchaseDate || null,
    }).returning();
    return this.mapPosition(row);
  }

  async updatePosition(userId: number, id: string, updates: Partial<StockPosition>): Promise<StockPosition | undefined> {
    const updateData: any = {};
    if (updates.shares !== undefined) updateData.shares = updates.shares;
    if (updates.purchasePrice !== undefined) updateData.purchasePrice = updates.purchasePrice;
    if (updates.currentPrice !== undefined) updateData.currentPrice = updates.currentPrice;
    if (updates.purchaseDate !== undefined) updateData.purchaseDate = updates.purchaseDate;

    const [row] = await db.update(stockPositions)
      .set(updateData)
      .where(and(eq(stockPositions.userId, userId), eq(stockPositions.id, parseInt(id))))
      .returning();
    if (!row) return undefined;
    return this.mapPosition(row);
  }

  async removePosition(userId: number, id: string): Promise<void> {
    await db.delete(stockPositions).where(and(eq(stockPositions.userId, userId), eq(stockPositions.id, parseInt(id))));
  }

  async getWatchlist(userId: number): Promise<WatchlistItem[]> {
    const rows = await db.select().from(watchlistItems).where(eq(watchlistItems.userId, userId)).orderBy(desc(watchlistItems.addedAt));
    return rows.map(r => ({
      id: r.id,
      ticker: r.ticker,
      companyName: r.companyName,
      addedAt: r.addedAt.toISOString(),
    }));
  }

  async addToWatchlist(userId: number, item: InsertWatchlistItem): Promise<WatchlistItem> {
    const [row] = await db.insert(watchlistItems).values({
      userId,
      ticker: item.ticker.toUpperCase(),
      companyName: item.companyName,
    }).returning();
    return {
      id: row.id,
      ticker: row.ticker,
      companyName: row.companyName,
      addedAt: row.addedAt.toISOString(),
    };
  }

  async removeFromWatchlist(userId: number, id: number): Promise<void> {
    await db.delete(watchlistItems).where(and(eq(watchlistItems.userId, userId), eq(watchlistItems.id, id)));
  }

  async isInWatchlist(userId: number, ticker: string): Promise<boolean> {
    const rows = await db.select().from(watchlistItems).where(and(eq(watchlistItems.userId, userId), eq(watchlistItems.ticker, ticker.toUpperCase())));
    return rows.length > 0;
  }

  async getAlerts(userId: number): Promise<PriceAlert[]> {
    const rows = await db.select().from(priceAlerts).where(eq(priceAlerts.userId, userId)).orderBy(desc(priceAlerts.createdAt));
    return rows.map(r => ({
      id: r.id,
      ticker: r.ticker,
      companyName: r.companyName,
      targetPrice: r.targetPrice,
      direction: r.direction as "above" | "below",
      triggered: r.triggered,
      triggeredAt: r.triggeredAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  // Used by the background alert checker across all users.
  async getAllActiveAlerts(): Promise<PriceAlert[]> {
    const rows = await db.select().from(priceAlerts).where(eq(priceAlerts.triggered, false));
    return rows.map(r => ({
      id: r.id,
      ticker: r.ticker,
      companyName: r.companyName,
      targetPrice: r.targetPrice,
      direction: r.direction as "above" | "below",
      triggered: r.triggered,
      triggeredAt: r.triggeredAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async addAlert(userId: number, alert: InsertPriceAlert): Promise<PriceAlert> {
    const [row] = await db.insert(priceAlerts).values({
      userId,
      ticker: alert.ticker.toUpperCase(),
      companyName: alert.companyName,
      targetPrice: alert.targetPrice,
      direction: alert.direction,
    }).returning();
    return {
      id: row.id,
      ticker: row.ticker,
      companyName: row.companyName,
      targetPrice: row.targetPrice,
      direction: row.direction as "above" | "below",
      triggered: row.triggered,
      triggeredAt: row.triggeredAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async removeAlert(userId: number, id: number): Promise<void> {
    await db.delete(priceAlerts).where(and(eq(priceAlerts.userId, userId), eq(priceAlerts.id, id)));
  }

  async triggerAlert(id: number): Promise<void> {
    await db.update(priceAlerts)
      .set({ triggered: true, triggeredAt: new Date() })
      .where(eq(priceAlerts.id, id));
  }

  async getTriggeredAlerts(userId: number): Promise<PriceAlert[]> {
    const rows = await db.select().from(priceAlerts).where(and(eq(priceAlerts.userId, userId), eq(priceAlerts.triggered, true)));
    return rows.map(r => ({
      id: r.id,
      ticker: r.ticker,
      companyName: r.companyName,
      targetPrice: r.targetPrice,
      direction: r.direction as "above" | "below",
      triggered: r.triggered,
      triggeredAt: r.triggeredAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async clearTriggeredAlerts(userId: number): Promise<void> {
    await db.delete(priceAlerts).where(and(eq(priceAlerts.userId, userId), eq(priceAlerts.triggered, true)));
  }

  async saveAnalysis(userId: number, ticker: string, companyName: string, analysis: AIAnalysis, priceAtAnalysis: number | null): Promise<AnalysisHistoryEntry> {
    const [row] = await db.insert(analysisHistory).values({
      userId,
      ticker: ticker.toUpperCase(),
      companyName,
      recommendation: analysis.recommendation,
      confidence: analysis.confidence,
      summary: analysis.summary,
      keyPoints: JSON.stringify(analysis.keyPoints),
      risks: JSON.stringify(analysis.risks),
      opportunities: JSON.stringify(analysis.opportunities),
      targetPrice: analysis.targetPrice ?? null,
      timeHorizon: analysis.timeHorizon,
      priceAtAnalysis,
      analystSentiment: JSON.stringify(analysis.analystSentiment),
    }).returning();
    return {
      id: row.id,
      ticker: row.ticker,
      companyName: row.companyName,
      recommendation: row.recommendation,
      confidence: row.confidence,
      summary: row.summary,
      keyPoints: safeJsonParse(row.keyPoints, []),
      risks: safeJsonParse(row.risks, []),
      opportunities: safeJsonParse(row.opportunities, []),
      targetPrice: row.targetPrice,
      timeHorizon: row.timeHorizon,
      priceAtAnalysis: row.priceAtAnalysis,
      analystSentiment: row.analystSentiment ? safeJsonParse(row.analystSentiment, null) : null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async getAnalysisHistory(userId: number, ticker: string): Promise<AnalysisHistoryEntry[]> {
    const rows = await db.select().from(analysisHistory)
      .where(and(eq(analysisHistory.userId, userId), eq(analysisHistory.ticker, ticker.toUpperCase())))
      .orderBy(desc(analysisHistory.createdAt));
    return rows.map(r => ({
      id: r.id,
      ticker: r.ticker,
      companyName: r.companyName,
      recommendation: r.recommendation,
      confidence: r.confidence,
      summary: r.summary,
      keyPoints: safeJsonParse(r.keyPoints, []),
      risks: safeJsonParse(r.risks, []),
      opportunities: safeJsonParse(r.opportunities, []),
      targetPrice: r.targetPrice,
      timeHorizon: r.timeHorizon,
      priceAtAnalysis: r.priceAtAnalysis,
      analystSentiment: r.analystSentiment ? safeJsonParse(r.analystSentiment, null) : null,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async getAllAnalysisHistory(userId: number): Promise<AnalysisHistoryEntry[]> {
    const rows = await db.select().from(analysisHistory)
      .where(eq(analysisHistory.userId, userId))
      .orderBy(desc(analysisHistory.createdAt));
    return rows.map(r => ({
      id: r.id,
      ticker: r.ticker,
      companyName: r.companyName,
      recommendation: r.recommendation,
      confidence: r.confidence,
      summary: r.summary,
      keyPoints: safeJsonParse(r.keyPoints, []),
      risks: safeJsonParse(r.risks, []),
      opportunities: safeJsonParse(r.opportunities, []),
      targetPrice: r.targetPrice,
      timeHorizon: r.timeHorizon,
      priceAtAnalysis: r.priceAtAnalysis,
      analystSentiment: r.analystSentiment ? safeJsonParse(r.analystSentiment, null) : null,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async getInvestorProfile(userId: number): Promise<InvestorProfile | null> {
    const rows = await db.select().from(investorProfile).where(eq(investorProfile.userId, userId)).limit(1);
    if (rows.length === 0) return null;
    const r = rows[0];
    return {
      id: r.id,
      riskTolerance: r.riskTolerance as any,
      investmentHorizon: r.investmentHorizon as any,
      ageBracket: r.ageBracket as any,
      taxBracket: r.taxBracket as any,
      goals: r.goals as any,
    };
  }

  async upsertInvestorProfile(userId: number, profile: InsertInvestorProfile): Promise<InvestorProfile> {
    const existing = await db.select().from(investorProfile).where(eq(investorProfile.userId, userId)).limit(1);
    if (existing.length > 0) {
      const [row] = await db.update(investorProfile)
        .set({
          riskTolerance: profile.riskTolerance,
          investmentHorizon: profile.investmentHorizon,
          ageBracket: profile.ageBracket,
          taxBracket: profile.taxBracket,
          goals: profile.goals,
        })
        .where(eq(investorProfile.id, existing[0].id))
        .returning();
      return {
        id: row.id,
        riskTolerance: row.riskTolerance as any,
        investmentHorizon: row.investmentHorizon as any,
        ageBracket: row.ageBracket as any,
        taxBracket: row.taxBracket as any,
        goals: row.goals as any,
      };
    }
    const [row] = await db.insert(investorProfile).values({
      userId,
      riskTolerance: profile.riskTolerance,
      investmentHorizon: profile.investmentHorizon,
      ageBracket: profile.ageBracket,
      taxBracket: profile.taxBracket,
      goals: profile.goals,
    }).returning();
    return {
      id: row.id,
      riskTolerance: row.riskTolerance as any,
      investmentHorizon: row.investmentHorizon as any,
      ageBracket: row.ageBracket as any,
      taxBracket: row.taxBracket as any,
      goals: row.goals as any,
    };
  }

  async getCachedPortfolioAnalysis(userId: number, maxAgeMinutes: number = 30): Promise<any | null> {
    const rows = await db.select().from(portfolioAnalysisCache)
      .where(eq(portfolioAnalysisCache.userId, userId))
      .orderBy(desc(portfolioAnalysisCache.createdAt))
      .limit(1);
    if (rows.length === 0) return null;
    const row = rows[0];
    const ageMs = Date.now() - row.createdAt.getTime();
    if (ageMs > maxAgeMinutes * 60 * 1000) return null;
    try {
      return JSON.parse(row.analysisData);
    } catch {
      return null;
    }
  }

  async saveCachedPortfolioAnalysis(userId: number, data: any): Promise<void> {
    await db.delete(portfolioAnalysisCache).where(eq(portfolioAnalysisCache.userId, userId));
    await db.insert(portfolioAnalysisCache).values({
      userId,
      analysisData: JSON.stringify(data),
    });
  }

  async savePortfolioSnapshot(userId: number, snapshot: { totalValue: number; totalCostBasis: number; totalGain: number; positionCount: number; positionsData: string; snapshotDate: string }): Promise<void> {
    const existing = await db.select().from(portfolioSnapshots)
      .where(and(eq(portfolioSnapshots.userId, userId), eq(portfolioSnapshots.snapshotDate, snapshot.snapshotDate)))
      .limit(1);
    if (existing.length > 0) {
      await db.update(portfolioSnapshots)
        .set({
          totalValue: snapshot.totalValue,
          totalCostBasis: snapshot.totalCostBasis,
          totalGain: snapshot.totalGain,
          positionCount: snapshot.positionCount,
          positionsData: snapshot.positionsData,
        })
        .where(eq(portfolioSnapshots.id, existing[0].id));
    } else {
      await db.insert(portfolioSnapshots).values({
        userId,
        totalValue: snapshot.totalValue,
        totalCostBasis: snapshot.totalCostBasis,
        totalGain: snapshot.totalGain,
        positionCount: snapshot.positionCount,
        positionsData: snapshot.positionsData,
        snapshotDate: snapshot.snapshotDate,
      });
    }
  }

  async getPortfolioSnapshots(userId: number, limit: number = 90): Promise<any[]> {
    const rows = await db.select().from(portfolioSnapshots)
      .where(eq(portfolioSnapshots.userId, userId))
      .orderBy(desc(portfolioSnapshots.snapshotDate))
      .limit(limit);
    return rows.map(r => ({
      id: r.id,
      totalValue: r.totalValue,
      totalCostBasis: r.totalCostBasis,
      totalGain: r.totalGain,
      positionCount: r.positionCount,
      positionsData: safeJsonParse(r.positionsData, []),
      snapshotDate: r.snapshotDate,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  private mapBudgetEntry(r: any): BudgetEntry {
    return {
      id: r.id,
      name: r.name,
      amount: r.amount,
      type: r.type,
      category: r.category,
      frequency: r.frequency,
      createdAt: r.createdAt.toISOString(),
    };
  }

  async getBudgetEntries(userId: number): Promise<BudgetEntry[]> {
    const rows = await db.select().from(budgetEntries).where(eq(budgetEntries.userId, userId)).orderBy(desc(budgetEntries.createdAt));
    return rows.map(r => this.mapBudgetEntry(r));
  }

  async addBudgetEntry(userId: number, entry: InsertBudgetEntry): Promise<BudgetEntry> {
    const [row] = await db.insert(budgetEntries).values({ ...entry, userId }).returning();
    return this.mapBudgetEntry(row);
  }

  async updateBudgetEntry(userId: number, id: number, entry: Partial<InsertBudgetEntry>): Promise<BudgetEntry | undefined> {
    const [row] = await db.update(budgetEntries).set(entry).where(and(eq(budgetEntries.userId, userId), eq(budgetEntries.id, id))).returning();
    return row ? this.mapBudgetEntry(row) : undefined;
  }

  async deleteBudgetEntry(userId: number, id: number): Promise<void> {
    await db.delete(budgetEntries).where(and(eq(budgetEntries.userId, userId), eq(budgetEntries.id, id)));
  }
}

export const storage = new DatabaseStorage();
