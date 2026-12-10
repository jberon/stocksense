import { Router } from "express";
import { getMarketOverview, getSectorPerformance, getMarketMovers, getGlobalNews } from "../services/stockData";
import { openai } from "../services/aiAnalysis";
import { withCache } from "../services/cache";

interface MarketBriefing {
  sentiment: "bullish" | "bearish" | "neutral" | "cautious";
  sentimentScore: number;
  headline: string;
  summary: string;
  fearGreedIndex: number;
  fearGreedLabel: string;
  fedOutlook: {
    currentRate: string;
    direction: string;
    nextMeeting: string;
    summary: string;
  };
  geopoliticalRisks: Array<{
    title: string;
    severity: "high" | "medium" | "low";
    impact: string;
    region: string;
  }>;
  keyRisks: string[];
  opportunities: string[];
  catalysts: Array<{
    date: string;
    event: string;
    impact: string;
  }>;
  expertConsensus: string;
  sectorOutlook: string;
  generatedAt: string;
}

async function generateMarketBriefing(
  news: any[],
  indices: any,
  sectors: any[],
  movers: any
): Promise<MarketBriefing> {
  return withCache("market_briefing_ai", async () => {
    const newsHeadlines = news
      .slice(0, 15)
      .map((n: any) => `- ${n.title} (${n.source})`)
      .join("\n");

    const indexSummary = (indices || [])
      .map((i: any) => `${i.name}: ${i.price?.toFixed(2)} (${i.changePercent >= 0 ? "+" : ""}${i.changePercent?.toFixed(2)}%)`)
      .join(", ");

    const sectorSummary = (sectors || [])
      .slice(0, 11)
      .map((s: any) => `${s.name}: ${s.changePercent >= 0 ? "+" : ""}${s.changePercent?.toFixed(2)}%`)
      .join(", ");

    const prompt = `You are an elite market intelligence analyst providing a briefing for a tech-focused retail investor. Today's date is ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}.

CURRENT MARKET DATA:
Indices: ${indexSummary || "Unavailable"}
Sectors: ${sectorSummary || "Unavailable"}
Top Gainers: ${movers?.gainers?.map((g: any) => `${g.symbol} +${g.changePercent?.toFixed(1)}%`).join(", ") || "N/A"}
Top Losers: ${movers?.losers?.map((l: any) => `${l.symbol} ${l.changePercent?.toFixed(1)}%`).join(", ") || "N/A"}

LATEST NEWS HEADLINES:
${newsHeadlines || "No headlines available"}

Provide a comprehensive market intelligence briefing as JSON with this exact structure:
{
  "sentiment": "bullish" | "bearish" | "neutral" | "cautious",
  "sentimentScore": (number 0-100, 0=extreme fear, 100=extreme greed),
  "headline": (one-line market pulse headline, punchy and insightful),
  "summary": (2-3 sentence executive summary of market conditions),
  "fearGreedIndex": (number 0-100 based on current conditions, volatility signals, news tone),
  "fearGreedLabel": "Extreme Fear" | "Fear" | "Neutral" | "Greed" | "Extreme Greed",
  "fedOutlook": {
    "currentRate": (current Fed funds rate range as string),
    "direction": "holding" | "cutting" | "hiking",
    "nextMeeting": (approximate next FOMC meeting date),
    "summary": (2-3 sentences on rate outlook and implications)
  },
  "geopoliticalRisks": [
    {
      "title": (risk name),
      "severity": "high" | "medium" | "low",
      "impact": (one sentence on market impact),
      "region": (geographic region)
    }
  ],
  "keyRisks": [(3-5 specific risks investors should monitor)],
  "opportunities": [(3-5 specific opportunities in current market)],
  "catalysts": [
    {
      "date": (approximate date or timeframe),
      "event": (catalyst description),
      "impact": (expected market impact)
    }
  ],
  "expertConsensus": (2-3 sentences summarizing what major analysts/firms are saying),
  "sectorOutlook": (2-3 sentences on which sectors look strong/weak and why)
}

Be specific, data-driven, and actionable. Reference real current events, Fed policy, tariffs, geopolitical tensions, earnings seasons, and macroeconomic indicators. Do NOT use generic filler — every point should be grounded in current reality.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are a market intelligence analyst. Respond only with valid JSON." },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 2000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error("No AI response");

    const briefing = JSON.parse(content) as MarketBriefing;
    briefing.generatedAt = new Date().toISOString();
    return briefing;
  }, { fallback: getDefaultBriefing(), ttl: 30 * 60 * 1000 });
}

function getDefaultBriefing(): MarketBriefing {
  return {
    sentiment: "neutral",
    sentimentScore: 50,
    headline: "Market data loading — AI briefing will generate shortly",
    summary: "Waiting for market data to generate an AI-powered briefing. This usually takes a few seconds on first load.",
    fearGreedIndex: 50,
    fearGreedLabel: "Neutral",
    fedOutlook: {
      currentRate: "Loading...",
      direction: "holding",
      nextMeeting: "Loading...",
      summary: "Fed outlook will be available once the AI briefing generates.",
    },
    geopoliticalRisks: [],
    keyRisks: ["Data loading..."],
    opportunities: ["Data loading..."],
    catalysts: [],
    expertConsensus: "Expert consensus will be available once the AI briefing generates.",
    sectorOutlook: "Sector outlook will be available once the AI briefing generates.",
    generatedAt: new Date().toISOString(),
  };
}

export function registerIntelligenceRoutes(): Router {
  const router = Router();

  router.get("/api/intelligence", async (_req, res) => {
    try {
      const [overview, sectors, movers, news] = await Promise.allSettled([
        getMarketOverview(),
        getSectorPerformance(),
        getMarketMovers(),
        getGlobalNews(),
      ]);

      const overviewData = overview.status === "fulfilled" ? overview.value : [];
      const sectorsData = sectors.status === "fulfilled" ? sectors.value : [];
      const moversData = movers.status === "fulfilled" ? movers.value : { gainers: [], losers: [] };
      const newsData = news.status === "fulfilled" ? news.value : [];

      let briefing: MarketBriefing;
      try {
        briefing = await generateMarketBriefing(newsData, overviewData, sectorsData, moversData);
      } catch (err) {
        console.error("AI briefing generation failed:", err);
        briefing = getDefaultBriefing();
      }

      res.json({
        briefing,
        indices: overviewData,
        sectors: sectorsData,
        movers: moversData,
        news: newsData,
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error("Intelligence endpoint error:", error);
      res.status(500).json({ error: error?.message || "Failed to generate market intelligence" });
    }
  });

  return router;
}
