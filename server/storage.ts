import type { StockPosition, InsertStockPosition, WatchlistItem, InsertWatchlistItem, PriceAlert, InsertPriceAlert, AnalysisHistoryEntry, AIAnalysis, InvestorProfile, InsertInvestorProfile, BudgetEntry, InsertBudgetEntry } from "@shared/schema";
import { stockPositions, watchlistItems, priceAlerts, analysisHistory, investorProfile, portfolioAnalysisCache, portfolioSnapshots, budgetEntries } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export interface IStorage {
  getPositions(): Promise<StockPosition[]>;
  getPosition(id: string): Promise<StockPosition | undefined>;
  addPosition(position: InsertStockPosition & { currentPrice: number }): Promise<StockPosition>;
  updatePosition(id: string, updates: Partial<StockPosition>): Promise<StockPosition | undefined>;
  removePosition(id: string): Promise<void>;

  getWatchlist(): Promise<WatchlistItem[]>;
  addToWatchlist(item: InsertWatchlistItem): Promise<WatchlistItem>;
  removeFromWatchlist(id: number): Promise<void>;
  isInWatchlist(ticker: string): Promise<boolean>;

  getAlerts(): Promise<PriceAlert[]>;
  getActiveAlerts(): Promise<PriceAlert[]>;
  addAlert(alert: InsertPriceAlert): Promise<PriceAlert>;
  removeAlert(id: number): Promise<void>;
  triggerAlert(id: number): Promise<void>;
  getTriggeredAlerts(): Promise<PriceAlert[]>;
  clearTriggeredAlerts(): Promise<void>;

  saveAnalysis(ticker: string, companyName: string, analysis: AIAnalysis, priceAtAnalysis: number | null): Promise<AnalysisHistoryEntry>;
  getAnalysisHistory(ticker: string): Promise<AnalysisHistoryEntry[]>;
  getAllAnalysisHistory(): Promise<AnalysisHistoryEntry[]>;

  getInvestorProfile(): Promise<InvestorProfile | null>;
  upsertInvestorProfile(profile: InsertInvestorProfile): Promise<InvestorProfile>;

  getCachedPortfolioAnalysis(maxAgeMinutes?: number): Promise<any | null>;
  saveCachedPortfolioAnalysis(data: any): Promise<void>;

  savePortfolioSnapshot(snapshot: { totalValue: number; totalCostBasis: number; totalGain: number; positionCount: number; positionsData: string; snapshotDate: string }): Promise<void>;
  getPortfolioSnapshots(limit?: number): Promise<any[]>;

  getBudgetEntries(): Promise<BudgetEntry[]>;
  addBudgetEntry(entry: InsertBudgetEntry): Promise<BudgetEntry>;
  updateBudgetEntry(id: number, entry: Partial<InsertBudgetEntry>): Promise<BudgetEntry | undefined>;
  deleteBudgetEntry(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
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

  async getPositions(): Promise<StockPosition[]> {
    const rows = await db.select().from(stockPositions).orderBy(desc(stockPositions.addedAt));
    return rows.map(r => this.mapPosition(r));
  }

  async getPosition(id: string): Promise<StockPosition | undefined> {
    const rows = await db.select().from(stockPositions).where(eq(stockPositions.id, parseInt(id)));
    if (rows.length === 0) return undefined;
    return this.mapPosition(rows[0]);
  }

  async addPosition(position: InsertStockPosition & { currentPrice: number }): Promise<StockPosition> {
    const [row] = await db.insert(stockPositions).values({
      ticker: position.ticker.toUpperCase(),
      companyName: position.companyName,
      shares: position.shares,
      purchasePrice: position.purchasePrice,
      currentPrice: position.currentPrice,
      purchaseDate: position.purchaseDate || null,
    }).returning();
    return this.mapPosition(row);
  }

  async updatePosition(id: string, updates: Partial<StockPosition>): Promise<StockPosition | undefined> {
    const updateData: any = {};
    if (updates.shares !== undefined) updateData.shares = updates.shares;
    if (updates.purchasePrice !== undefined) updateData.purchasePrice = updates.purchasePrice;
    if (updates.currentPrice !== undefined) updateData.currentPrice = updates.currentPrice;
    if (updates.purchaseDate !== undefined) updateData.purchaseDate = updates.purchaseDate;

    const [row] = await db.update(stockPositions)
      .set(updateData)
      .where(eq(stockPositions.id, parseInt(id)))
      .returning();
    if (!row) return undefined;
    return this.mapPosition(row);
  }

  async removePosition(id: string): Promise<void> {
    await db.delete(stockPositions).where(eq(stockPositions.id, parseInt(id)));
  }

  async getWatchlist(): Promise<WatchlistItem[]> {
    const rows = await db.select().from(watchlistItems).orderBy(desc(watchlistItems.addedAt));
    return rows.map(r => ({
      id: r.id,
      ticker: r.ticker,
      companyName: r.companyName,
      addedAt: r.addedAt.toISOString(),
    }));
  }

  async addToWatchlist(item: InsertWatchlistItem): Promise<WatchlistItem> {
    const [row] = await db.insert(watchlistItems).values({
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

  async removeFromWatchlist(id: number): Promise<void> {
    await db.delete(watchlistItems).where(eq(watchlistItems.id, id));
  }

  async isInWatchlist(ticker: string): Promise<boolean> {
    const rows = await db.select().from(watchlistItems).where(eq(watchlistItems.ticker, ticker.toUpperCase()));
    return rows.length > 0;
  }

  async getAlerts(): Promise<PriceAlert[]> {
    const rows = await db.select().from(priceAlerts).orderBy(desc(priceAlerts.createdAt));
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

  async getActiveAlerts(): Promise<PriceAlert[]> {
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

  async addAlert(alert: InsertPriceAlert): Promise<PriceAlert> {
    const [row] = await db.insert(priceAlerts).values({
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

  async removeAlert(id: number): Promise<void> {
    await db.delete(priceAlerts).where(eq(priceAlerts.id, id));
  }

  async triggerAlert(id: number): Promise<void> {
    await db.update(priceAlerts)
      .set({ triggered: true, triggeredAt: new Date() })
      .where(eq(priceAlerts.id, id));
  }

  async getTriggeredAlerts(): Promise<PriceAlert[]> {
    const rows = await db.select().from(priceAlerts).where(eq(priceAlerts.triggered, true));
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

  async clearTriggeredAlerts(): Promise<void> {
    await db.delete(priceAlerts).where(eq(priceAlerts.triggered, true));
  }

  async saveAnalysis(ticker: string, companyName: string, analysis: AIAnalysis, priceAtAnalysis: number | null): Promise<AnalysisHistoryEntry> {
    const [row] = await db.insert(analysisHistory).values({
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

  async getAnalysisHistory(ticker: string): Promise<AnalysisHistoryEntry[]> {
    const rows = await db.select().from(analysisHistory)
      .where(eq(analysisHistory.ticker, ticker.toUpperCase()))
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

  async getAllAnalysisHistory(): Promise<AnalysisHistoryEntry[]> {
    const rows = await db.select().from(analysisHistory)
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

  async getInvestorProfile(): Promise<InvestorProfile | null> {
    const rows = await db.select().from(investorProfile).limit(1);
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

  async upsertInvestorProfile(profile: InsertInvestorProfile): Promise<InvestorProfile> {
    const existing = await db.select().from(investorProfile).limit(1);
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

  async getCachedPortfolioAnalysis(maxAgeMinutes: number = 30): Promise<any | null> {
    const rows = await db.select().from(portfolioAnalysisCache)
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

  async saveCachedPortfolioAnalysis(data: any): Promise<void> {
    await db.delete(portfolioAnalysisCache);
    await db.insert(portfolioAnalysisCache).values({
      analysisData: JSON.stringify(data),
    });
  }

  async savePortfolioSnapshot(snapshot: { totalValue: number; totalCostBasis: number; totalGain: number; positionCount: number; positionsData: string; snapshotDate: string }): Promise<void> {
    const existing = await db.select().from(portfolioSnapshots)
      .where(eq(portfolioSnapshots.snapshotDate, snapshot.snapshotDate))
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
        totalValue: snapshot.totalValue,
        totalCostBasis: snapshot.totalCostBasis,
        totalGain: snapshot.totalGain,
        positionCount: snapshot.positionCount,
        positionsData: snapshot.positionsData,
        snapshotDate: snapshot.snapshotDate,
      });
    }
  }

  async getPortfolioSnapshots(limit: number = 90): Promise<any[]> {
    const rows = await db.select().from(portfolioSnapshots)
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

  async getBudgetEntries(): Promise<BudgetEntry[]> {
    const rows = await db.select().from(budgetEntries).orderBy(desc(budgetEntries.createdAt));
    return rows.map(r => this.mapBudgetEntry(r));
  }

  async addBudgetEntry(entry: InsertBudgetEntry): Promise<BudgetEntry> {
    const [row] = await db.insert(budgetEntries).values(entry).returning();
    return this.mapBudgetEntry(row);
  }

  async updateBudgetEntry(id: number, entry: Partial<InsertBudgetEntry>): Promise<BudgetEntry | undefined> {
    const [row] = await db.update(budgetEntries).set(entry).where(eq(budgetEntries.id, id)).returning();
    return row ? this.mapBudgetEntry(row) : undefined;
  }

  async deleteBudgetEntry(id: number): Promise<void> {
    await db.delete(budgetEntries).where(eq(budgetEntries.id, id));
  }
}

export const storage = new DatabaseStorage();
