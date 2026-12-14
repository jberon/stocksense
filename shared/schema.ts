import { z } from "zod";
import { pgTable, serial, text, real, timestamp, boolean, varchar, index, integer } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ========== Drizzle DB Tables ==========

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 50 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// Owner column for every per-user table. Nullable only so rows created before
// accounts existed can be claimed by the first account (see server/auth.ts).
const ownerId = () => integer("user_id").references(() => users.id, { onDelete: "cascade" });

export const stockPositions = pgTable("stock_positions", {
  id: serial("id").primaryKey(),
  userId: ownerId(),
  ticker: varchar("ticker", { length: 10 }).notNull(),
  companyName: text("company_name").notNull(),
  shares: real("shares").notNull(),
  purchasePrice: real("purchase_price").notNull(),
  currentPrice: real("current_price").notNull().default(0),
  purchaseDate: varchar("purchase_date", { length: 10 }),
  addedAt: timestamp("added_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
  index("stock_positions_ticker_idx").on(table.ticker),
  index("stock_positions_user_idx").on(table.userId),
]);

export const investorProfile = pgTable("investor_profile", {
  id: serial("id").primaryKey(),
  userId: ownerId(),
  riskTolerance: varchar("risk_tolerance", { length: 20 }).notNull().default("moderate"),
  investmentHorizon: varchar("investment_horizon", { length: 20 }).notNull().default("medium"),
  ageBracket: varchar("age_bracket", { length: 20 }).notNull().default("29"),
  taxBracket: varchar("tax_bracket", { length: 20 }).notNull().default("22"),
  goals: text("goals").notNull().default("growth"),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const watchlistItems = pgTable("watchlist_items", {
  id: serial("id").primaryKey(),
  userId: ownerId(),
  ticker: varchar("ticker", { length: 10 }).notNull(),
  companyName: text("company_name").notNull(),
  addedAt: timestamp("added_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
  index("watchlist_items_ticker_idx").on(table.ticker),
  index("watchlist_items_user_idx").on(table.userId),
]);

export const priceAlerts = pgTable("price_alerts", {
  id: serial("id").primaryKey(),
  userId: ownerId(),
  ticker: varchar("ticker", { length: 10 }).notNull(),
  companyName: text("company_name").notNull(),
  targetPrice: real("target_price").notNull(),
  direction: varchar("direction", { length: 10 }).notNull(),
  triggered: boolean("triggered").default(false).notNull(),
  triggeredAt: timestamp("triggered_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
  index("price_alerts_ticker_idx").on(table.ticker),
  index("price_alerts_user_idx").on(table.userId),
  index("price_alerts_triggered_idx").on(table.triggered),
]);

export const portfolioAnalysisCache = pgTable("portfolio_analysis_cache", {
  id: serial("id").primaryKey(),
  userId: ownerId(),
  analysisData: text("analysis_data").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const portfolioSnapshots = pgTable("portfolio_snapshots", {
  id: serial("id").primaryKey(),
  userId: ownerId(),
  totalValue: real("total_value").notNull(),
  totalCostBasis: real("total_cost_basis").notNull(),
  totalGain: real("total_gain").notNull(),
  positionCount: real("position_count").notNull(),
  positionsData: text("positions_data").notNull(),
  snapshotDate: varchar("snapshot_date", { length: 10 }).notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
  index("portfolio_snapshots_date_idx").on(table.snapshotDate),
  index("portfolio_snapshots_user_idx").on(table.userId),
]);

export const analysisHistory = pgTable("analysis_history", {
  id: serial("id").primaryKey(),
  userId: ownerId(),
  ticker: varchar("ticker", { length: 10 }).notNull(),
  companyName: text("company_name").notNull(),
  recommendation: varchar("recommendation", { length: 20 }).notNull(),
  confidence: real("confidence").notNull(),
  summary: text("summary").notNull(),
  keyPoints: text("key_points").notNull(),
  risks: text("risks").notNull(),
  opportunities: text("opportunities").notNull(),
  targetPrice: real("target_price"),
  timeHorizon: varchar("time_horizon", { length: 50 }).notNull(),
  priceAtAnalysis: real("price_at_analysis"),
  analystSentiment: text("analyst_sentiment"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
  index("analysis_history_ticker_idx").on(table.ticker),
  index("analysis_history_user_idx").on(table.userId),
]);

export const budgetEntries = pgTable("budget_entries", {
  id: serial("id").primaryKey(),
  userId: ownerId(),
  name: text("name").notNull(),
  amount: real("amount").notNull(),
  type: varchar("type", { length: 10 }).notNull(),
  category: varchar("category", { length: 50 }).notNull(),
  frequency: varchar("frequency", { length: 20 }).notNull().default("monthly"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
  index("budget_entries_type_idx").on(table.type),
  index("budget_entries_user_idx").on(table.userId),
]);

// ========== Zod Schemas ==========

// Stock position in portfolio
export const stockPositionSchema = z.object({
  id: z.string(),
  ticker: z.string().min(1).max(10),
  companyName: z.string().min(1),
  shares: z.number().positive(),
  purchasePrice: z.number().positive(),
  currentPrice: z.number().nonnegative(),
  purchaseDate: z.string().nullable().optional(),
  addedAt: z.string(),
});

export type StockPosition = z.infer<typeof stockPositionSchema>;

export const insertStockPositionSchema = z.object({
  ticker: z.string().min(1).max(10),
  companyName: z.string().min(1),
  shares: z.number().positive(),
  purchasePrice: z.number().positive(),
  purchaseDate: z.string().optional(),
});

export type InsertStockPosition = z.infer<typeof insertStockPositionSchema>;

export const investorProfileSchema = z.object({
  id: z.number().optional(),
  riskTolerance: z.enum(["conservative", "moderate", "aggressive"]),
  investmentHorizon: z.enum(["short", "medium", "long"]),
  ageBracket: z.string().min(1),
  taxBracket: z.enum(["10", "12", "22", "24", "32", "35", "37"]),
  goals: z.enum(["income", "growth", "preservation", "balanced"]),
});

export type InvestorProfile = z.infer<typeof investorProfileSchema>;

export const insertInvestorProfileSchema = investorProfileSchema.omit({ id: true });
export type InsertInvestorProfile = z.infer<typeof insertInvestorProfileSchema>;

// Watchlist item
export const watchlistItemSchema = z.object({
  id: z.number(),
  ticker: z.string().min(1).max(10),
  companyName: z.string().min(1),
  addedAt: z.string(),
});

export type WatchlistItem = z.infer<typeof watchlistItemSchema>;

export const insertWatchlistItemSchema = z.object({
  ticker: z.string().min(1).max(10),
  companyName: z.string().min(1),
});

export type InsertWatchlistItem = z.infer<typeof insertWatchlistItemSchema>;

// Price alert
export const priceAlertSchema = z.object({
  id: z.number(),
  ticker: z.string().min(1).max(10),
  companyName: z.string().min(1),
  targetPrice: z.number().positive(),
  direction: z.enum(["above", "below"]),
  triggered: z.boolean(),
  triggeredAt: z.string().nullable(),
  createdAt: z.string(),
});

export type PriceAlert = z.infer<typeof priceAlertSchema>;

export const insertPriceAlertSchema = z.object({
  ticker: z.string().min(1).max(10),
  companyName: z.string().min(1),
  targetPrice: z.number().positive(),
  direction: z.enum(["above", "below"]),
});

export const budgetEntrySchema = z.object({
  id: z.number(),
  name: z.string().min(1),
  amount: z.number().positive(),
  type: z.enum(["income", "expense"]),
  category: z.string().min(1).max(50),
  frequency: z.enum(["weekly", "biweekly", "monthly", "yearly"]),
  createdAt: z.string(),
});

export type BudgetEntry = z.infer<typeof budgetEntrySchema>;

export const insertBudgetEntrySchema = z.object({
  name: z.string().min(1),
  amount: z.number().positive(),
  type: z.enum(["income", "expense"]),
  category: z.string().min(1).max(50),
  frequency: z.enum(["weekly", "biweekly", "monthly", "yearly"]),
});

export type InsertBudgetEntry = z.infer<typeof insertBudgetEntrySchema>;

export type InsertPriceAlert = z.infer<typeof insertPriceAlertSchema>;

// Analysis history entry
export const analysisHistoryEntrySchema = z.object({
  id: z.number(),
  ticker: z.string(),
  companyName: z.string(),
  recommendation: z.string(),
  confidence: z.number(),
  summary: z.string(),
  keyPoints: z.array(z.string()),
  risks: z.array(z.string()),
  opportunities: z.array(z.string()),
  targetPrice: z.number().nullable(),
  timeHorizon: z.string(),
  priceAtAnalysis: z.number().nullable(),
  analystSentiment: z.object({
    bullish: z.number(),
    bearish: z.number(),
    neutral: z.number(),
  }).nullable(),
  createdAt: z.string(),
});

export type AnalysisHistoryEntry = z.infer<typeof analysisHistoryEntrySchema>;

// Stock quote data
export const stockQuoteSchema = z.object({
  symbol: z.string(),
  companyName: z.string(),
  currentPrice: z.number(),
  change: z.number(),
  changePercent: z.number(),
  high: z.number(),
  low: z.number(),
  open: z.number(),
  previousClose: z.number(),
  volume: z.number(),
  marketCap: z.number().optional(),
  peRatio: z.number().optional(),
  week52High: z.number().optional(),
  week52Low: z.number().optional(),
});

export type StockQuote = z.infer<typeof stockQuoteSchema>;

// News article
export const newsArticleSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  source: z.string(),
  url: z.string(),
  publishedAt: z.string(),
  sentiment: z.enum(["positive", "negative", "neutral"]),
  sentimentScore: z.number(),
});

export type NewsArticle = z.infer<typeof newsArticleSchema>;

// AI Analysis
export const aiAnalysisSchema = z.object({
  recommendation: z.enum(["buy", "hold", "trim", "sell"]),
  confidence: z.number().min(0).max(1),
  summary: z.string(),
  keyPoints: z.array(z.string()),
  risks: z.array(z.string()),
  opportunities: z.array(z.string()),
  targetPrice: z.number().optional(),
  timeHorizon: z.string(),
  analystSentiment: z.object({
    bullish: z.number().min(0).max(100),
    bearish: z.number().min(0).max(100),
    neutral: z.number().min(0).max(100),
  }),
  prominentInvestors: z.array(z.object({
    name: z.string(),
    firm: z.string().optional(),
    stance: z.enum(["bullish", "bearish", "neutral"]),
    comment: z.string(),
  })),
});

export type AIAnalysis = z.infer<typeof aiAnalysisSchema>;

// Stock search result
export const stockSearchResultSchema = z.object({
  symbol: z.string(),
  name: z.string(),
  type: z.string(),
  exchange: z.string(),
});

export type StockSearchResult = z.infer<typeof stockSearchResultSchema>;

// Historical price data point
export const pricePointSchema = z.object({
  date: z.string(),
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  volume: z.number(),
});

export type PricePoint = z.infer<typeof pricePointSchema>;

// Analysis request schema
export const analyzeRequestSchema = z.object({
  symbol: z.string().min(1).max(10),
});

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;

// Position request schema
export const addPositionRequestSchema = z.object({
  ticker: z.string().min(1).max(10),
  companyName: z.string().min(1),
  shares: z.number().positive(),
  purchasePrice: z.number().positive(),
  purchaseDate: z.string().optional(),
});

export type AddPositionRequest = z.infer<typeof addPositionRequestSchema>;

// Earnings data
export const earningsDataSchema = z.object({
  symbol: z.string(),
  earnings: z.array(z.object({
    fiscalDateEnding: z.string(),
    reportedDate: z.string().optional(),
    reportedEPS: z.number().nullable(),
    estimatedEPS: z.number().nullable(),
    surprise: z.number().nullable(),
    surprisePercentage: z.number().nullable(),
  })),
  nextEarningsDate: z.string().optional(),
});

export type EarningsData = z.infer<typeof earningsDataSchema>;

// Dividend data
export const dividendDataSchema = z.object({
  symbol: z.string(),
  dividendYield: z.number().nullable(),
  annualDividend: z.number().nullable(),
  exDividendDate: z.string().optional(),
  dividendHistory: z.array(z.object({
    exDate: z.string(),
    payDate: z.string().optional(),
    amount: z.number(),
  })),
});

export type DividendData = z.infer<typeof dividendDataSchema>;

// ========== Auth ==========

export const credentialsSchema = z.object({
  username: z.string().trim().toLowerCase().min(3, "Username must be at least 3 characters").max(50).regex(/^[a-z0-9_.-]+$/, "Use letters, numbers, dots, dashes, or underscores"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});
export type Credentials = z.infer<typeof credentialsSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export type PublicUser = { id: number; username: string; legacyDataAvailable?: boolean };
