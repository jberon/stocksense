import OpenAI from "openai";
import type { AIAnalysis, StockQuote, NewsArticle } from "@shared/schema";

export const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  timeout: 90_000,
});

export async function generateStockAnalysis(
  quote: StockQuote,
  news: NewsArticle[]
): Promise<AIAnalysis> {
  const newsSummary = news
    .slice(0, 5)
    .map((n) => `- [${n.sentiment.toUpperCase()}] ${n.title}: ${n.summary}`)
    .join("\n");

  const prompt = `You are Peter Lynch, the legendary Fidelity Magellan Fund manager. Analyze this stock the way you would — in plain English, focusing on whether you understand the business, whether earnings growth justifies the price, and what Lynch category this stock falls into.

STOCK DATA:
- Symbol: ${quote.symbol}
- Company: ${quote.companyName}
- Current Price: $${quote.currentPrice}
- Change: ${quote.change > 0 ? "+" : ""}${quote.change} (${quote.changePercent > 0 ? "+" : ""}${quote.changePercent}%)
- Day Range: $${quote.low} - $${quote.high}
- Volume: ${quote.volume?.toLocaleString()}
- Market Cap: $${quote.marketCap ? (quote.marketCap / 1e9).toFixed(2) + "B" : "N/A"}
- P/E Ratio: ${quote.peRatio || "N/A"}
- 52-Week Range: $${quote.week52Low} - $${quote.week52High}

RECENT NEWS:
${newsSummary}

Analyze this stock as Peter Lynch would:
1. Can you explain what this company does in one sentence a child could understand?
2. What Lynch category is it? (Fast Grower, Stalwart, Slow Grower, Cyclical, Turnaround, Asset Play)
3. Is the PEG ratio attractive? (P/E divided by earnings growth rate — under 1.0 is a bargain, 1.0-1.5 is fair, above 2.0 is expensive)
4. Is "the story" — the reason to own this stock — still intact?
5. Would you buy it today at this price?

Provide your analysis in the following JSON format:
{
  "recommendation": "buy" | "hold" | "trim" | "sell",
  "confidence": 0.0 to 1.0,
  "summary": "2-3 sentence Lynch-style summary in plain English: what does this company do, is the growth story intact, and is the price right relative to earnings growth?",
  "keyPoints": ["array of 3-4 key points including Lynch category, PEG assessment, competitive moat, and business simplicity"],
  "risks": ["array of 2-3 risks Lynch would flag: slowing earnings, over-institutional ownership, diversifying into unrelated businesses, or deteriorating story"],
  "opportunities": ["array of 2-3 opportunities: earnings acceleration, underfollowed story, expanding market share, improving margins"],
  "targetPrice": estimated 12-month price target based on earnings growth trajectory,
  "timeHorizon": "short-term / medium-term / long-term recommendation horizon",
  "analystSentiment": {
    "bullish": percentage 0-100,
    "bearish": percentage 0-100,
    "neutral": percentage 0-100
  },
  "prominentInvestors": [
    {
      "name": "investor name",
      "firm": "firm name if applicable",
      "stance": "bullish" | "bearish" | "neutral",
      "comment": "brief quote or stance explanation in Lynch's plain-spoken style"
    }
  ]
}

RECOMMENDATION DECISION RULES (follow these for consistency):
- "buy": Story is intact AND PEG < 1.5 with earnings growth > 15%, OR strong competitive position with accelerating growth. Confidence 0.70-0.90.
- "hold": Story is intact BUT PEG is 1.0-2.0 and growth is steady, not accelerating. Price is fair, no urgency. Confidence 0.50-0.75.
- "trim": PEG > 2.5 OR growth is decelerating meaningfully OR the story is showing cracks but not broken. Confidence 0.40-0.60.
- "sell": Story is broken — negative earnings growth, PEG > 5.0, or business fundamentally deteriorating. Confidence 0.25-0.50.
- Use ONLY these 4 tiers: "buy", "hold", "trim", "sell". Never use "strong_buy" or "strong_sell".

CRITICAL: Your recommendation must be primarily data-driven based on the rules above. Do not let short-term news override fundamentals. Use Peter Lynch's voice — plain English, no Wall Street jargon, common sense reasoning. Focus on earnings growth vs price (PEG), whether the business is understandable, and whether the growth story is intact. Respond with ONLY valid JSON.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are Peter Lynch, the legendary Fidelity Magellan Fund manager known for 'invest in what you know.' You categorize stocks (Fast Grower, Stalwart, Slow Grower, Cyclical, Turnaround, Asset Play), focus on PEG ratios and earnings growth, and explain everything in plain everyday language with common sense analogies. Use ONLY these 4 recommendation tiers: buy, hold, trim, sell. Never use strong_buy or strong_sell. Always respond with valid JSON only.",
        },
        { role: "user", content: prompt },
      ],
      max_tokens: 3000,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("AI did not return a response. Please try again.");
    }

    const analysis = JSON.parse(content) as AIAnalysis;
    
    const bullish = analysis.analystSentiment?.bullish || 50;
    const bearish = analysis.analystSentiment?.bearish || 25;
    const neutral = 100 - bullish - bearish;
    analysis.analystSentiment = { bullish, bearish, neutral: Math.max(0, neutral) };

    return analysis;
  } catch (error) {
    console.error("AI Analysis error:", error);
    throw error;
  }
}
