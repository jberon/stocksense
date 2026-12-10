import { openai } from "./aiAnalysis";
import { getStockQuote, getStockNews, getEnhancedMetrics, getSPYBenchmark, computePortfolioRisk, getGlobalNews } from "./stockData";
import type { GlobalNewsArticle } from "./stockData";
import type { PortfolioRiskMetrics } from "./riskCalculations";

interface Position {
  id: number | string;
  ticker: string;
  companyName: string;
  shares: number;
  purchasePrice: number;
  currentPrice: number;
  purchaseDate?: string | null;
}

interface InvestorProfile {
  riskTolerance: string;
  investmentHorizon: string;
  ageBracket: string;
  taxBracket: string;
  goals: string;
}

interface PositionWithData {
  position: Position;
  quote: any | null;
  news: any[];
  metrics: any;
}

export async function gatherPortfolioContext(positions: Position[]): Promise<{
  positionData: PositionWithData[];
  totalValue: number;
  totalCostBasis: number;
  totalGain: number;
  totalGainPercent: number;
}> {
  const positionData: PositionWithData[] = [];

  const batchSize = 3;
  for (let i = 0; i < positions.length; i += batchSize) {
    const batch = positions.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async (pos) => {
        let quote = null;
        let news: any[] = [];
        let metrics: any = {};
        try { quote = await getStockQuote(pos.ticker); } catch (err: any) { console.warn(`Quote failed ${pos.ticker}:`, err?.message); }
        try { news = await getStockNews(pos.ticker); } catch (err: any) { console.warn(`News failed ${pos.ticker}:`, err?.message); }
        try { metrics = await getEnhancedMetrics(pos.ticker); } catch (err: any) { console.warn(`Metrics failed ${pos.ticker}:`, err?.message); }
        return { position: pos, quote, news, metrics };
      })
    );
    positionData.push(...results);
    if (i + batchSize < positions.length) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }

  const totalValue = positionData.reduce((sum, pd) => {
    const price = pd.quote?.currentPrice ?? pd.position.currentPrice;
    return sum + price * pd.position.shares;
  }, 0);
  const totalCostBasis = positionData.reduce((sum, pd) => sum + pd.position.purchasePrice * pd.position.shares, 0);
  const totalGain = totalValue - totalCostBasis;
  const totalGainPercent = totalCostBasis > 0 ? (totalGain / totalCostBasis) * 100 : 0;

  return { positionData, totalValue, totalCostBasis, totalGain, totalGainPercent };
}

function buildStockDataForPrompt(
  positionData: PositionWithData[],
  totalValue: number,
  investorCtx: InvestorProfile,
  riskMetrics: PortfolioRiskMetrics
) {
  const now = new Date();

  return positionData.map((pd) => {
    const currentPrice = pd.quote?.currentPrice ?? pd.position.currentPrice;
    const marketValue = currentPrice * pd.position.shares;
    const costBasis = pd.position.purchasePrice * pd.position.shares;
    const gain = marketValue - costBasis;
    const gainPercent = costBasis > 0 ? (gain / costBasis) * 100 : 0;
    const weight = totalValue > 0 ? (marketValue / totalValue) * 100 : 0;

    const purchaseDate = pd.position.purchaseDate || null;
    let holdingPeriodDays = 365;
    let isLongTerm = true;
    if (purchaseDate) {
      const pDate = new Date(purchaseDate);
      holdingPeriodDays = Math.floor((now.getTime() - pDate.getTime()) / (1000 * 60 * 60 * 24));
      isLongTerm = holdingPeriodDays > 365;
    }

    const taxRate = isLongTerm ? Math.min(parseInt(investorCtx.taxBracket as string) * 0.6, 20) : parseInt(investorCtx.taxBracket as string);
    const estimatedTaxOnSale = gain > 0 ? gain * (taxRate / 100) : 0;
    const afterTaxGain = gain - estimatedTaxOnSale;

    const newsHeadlines = pd.news
      .slice(0, 5)
      .map((n: any, idx: number) => `  [${idx}] "${n.title}" (${n.source}, ${n.sentiment}, score: ${n.sentimentScore})`)
      .join("\n");

    return {
      symbol: pd.position.ticker,
      companyName: pd.quote?.companyName ?? pd.position.companyName,
      shares: pd.position.shares,
      purchasePrice: pd.position.purchasePrice,
      currentPrice,
      marketValue: parseFloat(marketValue.toFixed(2)),
      costBasis: parseFloat(costBasis.toFixed(2)),
      gain: parseFloat(gain.toFixed(2)),
      gainPercent: parseFloat(gainPercent.toFixed(2)),
      portfolioWeight: parseFloat(weight.toFixed(2)),
      peRatio: pd.quote?.peRatio ?? 0,
      marketCap: pd.quote?.marketCap ?? 0,
      week52High: pd.quote?.week52High ?? 0,
      week52Low: pd.quote?.week52Low ?? 0,
      changePercent: pd.quote?.changePercent ?? 0,
      purchaseDate,
      holdingPeriodDays,
      isLongTerm,
      taxRate: parseFloat(taxRate.toFixed(1)),
      estimatedTaxOnSale: parseFloat(estimatedTaxOnSale.toFixed(2)),
      afterTaxGain: parseFloat(afterTaxGain.toFixed(2)),
      beta: pd.metrics?.beta ?? null,
      forwardPE: pd.metrics?.forwardPE ?? null,
      priceToSales: pd.metrics?.priceToSales ?? null,
      priceToBook: pd.metrics?.priceToBook ?? null,
      epsGrowth: pd.metrics?.epsGrowth ?? null,
      revenueGrowth: pd.metrics?.revenueGrowthQuarterlyYoy ?? null,
      debtToEquity: pd.metrics?.debtToEquity ?? null,
      roe: pd.metrics?.roe ?? null,
      pegRatio: pd.metrics?.pegRatio ?? null,
      annualizedVolatility: riskMetrics.volatility[pd.position.ticker] ?? null,
      newsHeadlines,
      newsArticles: pd.news.slice(0, 5),
    };
  });
}

export async function generateFullAnalysis(
  positions: Position[],
  investorCtx: InvestorProfile
) {
  const { positionData, totalValue, totalCostBasis, totalGain, totalGainPercent } = await gatherPortfolioContext(positions);

  const weights: Record<string, number> = {};
  const symbols = positionData.map(pd => {
    const price = pd.quote?.currentPrice ?? pd.position.currentPrice;
    const mv = price * pd.position.shares;
    weights[pd.position.ticker] = totalValue > 0 ? mv / totalValue : 0;
    return pd.position.ticker;
  });

  const [benchmark, riskMetrics, globalNews] = await Promise.all([
    getSPYBenchmark("1Y"),
    computePortfolioRisk(symbols, weights),
    getGlobalNews(),
  ]);

  const macroContext = globalNews.length > 0
    ? globalNews.map(n => `- [${n.source}] ${n.title}`).join("\n")
    : "No major global news available at this time.";

  const stockDataForPrompt = buildStockDataForPrompt(positionData, totalValue, investorCtx, riskMetrics);

  const portfolioSummaryText = stockDataForPrompt
    .map((s) =>
      `${s.symbol} (${s.companyName}):
  Position: ${s.shares} shares, Purchase: $${s.purchasePrice}, Current: $${s.currentPrice}
  Market Value: $${s.marketValue}, Cost Basis: $${s.costBasis}, Weight: ${s.portfolioWeight}%
  Gain: $${s.gain} (${s.gainPercent}%)
  Purchase Date: ${s.purchaseDate || "unknown"}, Holding Period: ${s.holdingPeriodDays} days (${s.isLongTerm ? "LONG-TERM" : "SHORT-TERM"})
  Tax Rate: ${s.taxRate}%, Est. Tax on Sale: $${s.estimatedTaxOnSale}, After-Tax Gain: $${s.afterTaxGain}
  Valuation: P/E: ${s.peRatio}, Fwd P/E: ${s.forwardPE ?? "N/A"}, PEG: ${s.pegRatio ?? "N/A"}, P/S: ${s.priceToSales ?? "N/A"}, P/B: ${s.priceToBook ?? "N/A"}
  Fundamentals: EPS Growth: ${s.epsGrowth ?? "N/A"}%, Rev Growth: ${s.revenueGrowth ?? "N/A"}%, ROE: ${s.roe ?? "N/A"}%, D/E: ${s.debtToEquity ?? "N/A"}
  Risk: Beta: ${s.beta ?? "N/A"}, Annualized Volatility: ${s.annualizedVolatility ?? "N/A"}%
  Market Cap: $${s.marketCap ? (s.marketCap / 1e9).toFixed(2) + "B" : "N/A"}, 52-Week: $${s.week52Low} - $${s.week52High}
  Recent News:
${s.newsHeadlines || "  No recent news available"}`
    )
    .join("\n\n");

  const riskSummary = `Portfolio Beta: ${riskMetrics.portfolioBeta}
Average Correlation: ${riskMetrics.avgCorrelation}
${riskMetrics.highCorrelationWarnings.length > 0 ? "High Correlation Warnings:\n" + riskMetrics.highCorrelationWarnings.map(w => "  - " + w).join("\n") : "No extreme correlation pairs"}
Top Correlated Pairs: ${riskMetrics.correlationPairs.slice(0, 5).map(p => `${p.stock1}/${p.stock2}: ${p.correlation}`).join(", ")}`;

  const prompt = `You are Peter Lynch, the legendary manager of the Fidelity Magellan Fund. You believe in "invest in what you know," thorough company research, and long-term growth investing. You categorize every stock and focus on earnings growth relative to price (PEG ratio). You speak in plain, accessible language and use real-world observations to explain your reasoning.

IMPORTANT CONTEXT: This is the investor's TECH-FOCUSED portfolio only — not their entire investment portfolio. They likely hold other assets elsewhere. Do NOT suggest diversifying into healthcare, utilities, bonds, or other non-tech sectors. Instead, evaluate whether the tech positions themselves are well-balanced across different segments of technology (cloud, AI, cybersecurity, consumer tech, etc.).

INVESTOR PROFILE:
Risk Tolerance: ${investorCtx.riskTolerance}
Investment Horizon: ${investorCtx.investmentHorizon} (${investorCtx.investmentHorizon === "short" ? "1-2 years" : investorCtx.investmentHorizon === "medium" ? "3-7 years" : "8+ years"})
Age: ${investorCtx.ageBracket} years old
Federal Tax Bracket: ${investorCtx.taxBracket}%
Investment Goals: ${investorCtx.goals}

CURRENT GLOBAL & MACRO NEWS (factor these into your analysis — geopolitical events, economic data, and market-moving headlines should influence risk assessment, scenario analysis, and recommendations):
${macroContext}

PORTFOLIO OVERVIEW:
Total Value: $${totalValue.toFixed(2)}
Total Cost Basis: $${totalCostBasis.toFixed(2)}
Total Gain: $${totalGain.toFixed(2)} (${totalGainPercent.toFixed(2)}%)
Number of Positions: ${positions.length}

BENCHMARK COMPARISON:
S&P 500 (SPY) 1-Year Return: ${benchmark.returnPercent}%
Portfolio Return vs Benchmark: ${(totalGainPercent - benchmark.returnPercent).toFixed(2)}% ${totalGainPercent > benchmark.returnPercent ? "outperformance" : "underperformance"}

PORTFOLIO RISK METRICS:
${riskSummary}

INDIVIDUAL POSITIONS WITH FUNDAMENTALS & NEWS:
${portfolioSummaryText}

Analyze this portfolio the way Peter Lynch would. For each stock, determine its Lynch category (Fast Grower, Stalwart, Slow Grower, Cyclical, Turnaround, or Asset Play). Evaluate whether "the story" behind owning each stock is still intact. Focus heavily on the PEG ratio — a PEG under 1.0 is attractive, 1.0-1.5 is fair, above 2.0 is expensive. Use plain, everyday language like Lynch would.

Provide your analysis as JSON with this exact structure:
{
  "stockAnalyses": [
    {
      "symbol": "TICKER",
      "recommendation": "buy" | "hold" | "trim" | "sell",
      "confidence": 0.0 to 1.0,
      "confidenceDrivers": ["2-3 factors driving confidence level, referencing Lynch principles like PEG, earnings growth, or story integrity"],
      "summary": "2-3 sentence Lynch-style analysis: what does this company do in plain English, is the story still intact, and is the price right relative to earnings growth?",
      "keyPoints": ["3-4 key points including Lynch stock category, PEG assessment, competitive advantage, and whether you can explain this business to a child"],
      "risks": ["2-3 risks — Lynch would flag slowing earnings growth, institutional over-ownership, diversification into unrelated businesses, or deteriorating fundamentals"],
      "opportunities": ["2-3 opportunities — focus on earnings acceleration, underfollowed stories, expanding market share, or improving margins"],
      "taxConsiderations": "1-2 sentences on tax implications of selling (reference holding period and tax rate)",
      "scenarioAnalysis": {
        "bull": { "price": number, "thesis": "1 sentence bull case grounded in earnings growth trajectory" },
        "base": { "price": number, "thesis": "1 sentence base case based on current growth rate continuing" },
        "bear": { "price": number, "thesis": "1 sentence bear case if growth slows or story breaks down" }
      },
      "newsRelevance": [{ "newsIndex": 0, "relevance": "1 sentence" }]
    }
  ],
  "portfolioInsights": {
    "overallStrategy": "3-4 sentence Lynch-style strategy: focus on owning great growth companies you understand, trim what you can't explain, and let your winners run. Reference the investor's profile.",
    "concentrationRisk": "Lynch believed in concentration over diversification when you know your stocks well — assess whether this portfolio's concentration is justified by the quality of the stories",
    "sectorExposure": "sector analysis — Lynch would note this is heavily tech-focused and suggest whether that's fine because you understand tech, or risky because all eggs are in one basket",
    "riskAssessment": "2-3 sentences — Lynch cared less about beta and more about whether earnings are growing. Assess real business risk, not just market volatility.",
    "benchmarkAnalysis": "2-3 sentences — Lynch beat the market by picking great growth stocks, not by tracking the index. Explain the outperformance/underperformance through the lens of stock picking quality.",
    "taxStrategy": "2-3 sentences on tax-efficient moves — Lynch would say never sell a winner just to take profits, but do harvest losses from broken stories to offset gains",
    "topPerformers": ["ticker symbols"],
    "underperformers": ["ticker symbols"],
    "actionItems": ["5-7 specific, numbered actions in Lynch's voice — reference tickers, dollar amounts, PEG ratios, and whether the story is intact. Be direct and practical."]
  }
}

RECOMMENDATION DECISION RULES (follow these closely for consistency):
- "buy": Story is intact AND (PEG < 1.5 with earnings growth > 15%) OR (strong competitive position with accelerating growth). Confidence 0.70-0.90.
- "hold": Story is intact BUT (PEG is 1.0-2.0 and growth is steady, not accelerating) OR (price is fair relative to earnings, no urgency to add). Confidence 0.50-0.75.
- "trim": Position is > 25% of portfolio OR PEG > 2.5 OR growth is decelerating meaningfully OR the story is showing cracks but not broken. Confidence 0.40-0.60.
- "sell": Story is broken (negative earnings growth, loss > 30% with no recovery thesis, PEG > 5.0, or business fundamentally deteriorating). Confidence 0.25-0.50.
- Use ONLY these 4 tiers: "buy", "hold", "trim", "sell". Never use "strong_buy" or "strong_sell".

CRITICAL INSTRUCTIONS:
- Your recommendation must be primarily data-driven based on the decision rules above. Do not let short-term news sentiment override fundamental analysis.
- Channel Peter Lynch's voice: plain English, no Wall Street jargon, use analogies and common sense reasoning
- Always mention the Lynch stock category for each position (Fast Grower, Stalwart, Slow Grower, Cyclical, Turnaround, Asset Play)
- PEG ratio is king — always reference it when available. A company growing earnings 25% with a P/E of 25 (PEG=1.0) is fairly valued. Growing 25% with P/E of 15 (PEG=0.6) is a bargain.
- "The story" matters most: Why do you own this stock? Has anything changed? If the reason you bought it no longer applies, sell it regardless of price.
- Lynch's rule: "Selling your winners and holding your losers is like cutting the flowers and watering the weeds." Don't recommend selling winners just because they've gone up.
- Let winners run if earnings growth supports it. Sell losers whose stories have broken down.
- Tailor advice to the investor's risk tolerance (${investorCtx.riskTolerance}) and time horizon (${investorCtx.investmentHorizon})
- Tax considerations must reference actual holding period and capital gains type
- Action items must be specific: "Trim GOOGL by 20% ($X value)" not "Consider reducing GOOGL"
- Reference news articles by index [0], [1] etc.
- Respond with ONLY valid JSON`;

  let aiResult: any = null;
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are Peter Lynch, the legendary Fidelity Magellan Fund manager. You believe in investing in what you know, buying growth at a reasonable price (PEG ratio focus), categorizing stocks (Fast Grower, Stalwart, Slow Grower, Cyclical, Turnaround, Asset Play), and holding winners long-term. You speak in plain, accessible language with real-world analogies. You always consider tax implications and the investor's specific situation. Use ONLY these 4 recommendation tiers: buy, hold, trim, sell. Never use strong_buy or strong_sell. Always respond with valid JSON only.",
        },
        { role: "user", content: prompt },
      ],
      max_tokens: 8000,
      response_format: { type: "json_object" },
    });
    const content = response.choices[0]?.message?.content;
    const finishReason = response.choices[0]?.finish_reason;
    if (finishReason === "length") {
      console.error("Portfolio AI analysis truncated - response hit token limit");
    }
    if (content) {
      aiResult = JSON.parse(content);
    } else {
      console.error("Portfolio AI analysis returned null content, finish_reason:", finishReason);
    }
  } catch (aiError: any) {
    console.error("Portfolio AI analysis error:", aiError?.message);
  }

  const stockAnalyses = stockDataForPrompt.map((s) => {
    const aiStock = aiResult?.stockAnalyses?.find((a: any) => a.symbol?.toUpperCase() === s.symbol.toUpperCase());

    const newsArticles = s.newsArticles.map((n: any, idx: number) => {
      const relevanceMatch = aiStock?.newsRelevance?.find((nr: any) => nr.newsIndex === idx);
      return {
        title: n.title, source: n.source, url: n.url, publishedAt: n.publishedAt,
        sentiment: n.sentiment, sentimentScore: n.sentimentScore,
        relevance: relevanceMatch?.relevance ?? `Recent ${n.sentiment} news from ${n.source} regarding ${s.companyName}.`,
      };
    });

    const baseResult = {
      symbol: s.symbol, companyName: s.companyName, shares: s.shares,
      purchasePrice: s.purchasePrice, currentPrice: s.currentPrice,
      marketValue: s.marketValue, costBasis: s.costBasis,
      gain: s.gain, gainPercent: s.gainPercent, portfolioWeight: s.portfolioWeight,
      purchaseDate: s.purchaseDate, holdingPeriodDays: s.holdingPeriodDays,
      isLongTerm: s.isLongTerm, taxRate: s.taxRate,
      estimatedTaxOnSale: s.estimatedTaxOnSale, afterTaxGain: s.afterTaxGain,
      beta: s.beta, forwardPE: s.forwardPE, priceToSales: s.priceToSales,
      epsGrowth: s.epsGrowth, revenueGrowth: s.revenueGrowth,
      annualizedVolatility: s.annualizedVolatility,
      newsArticles,
    };

    if (aiStock) {
      return {
        ...baseResult,
        recommendation: aiStock.recommendation || "hold",
        confidence: aiStock.confidence ?? 0.5,
        confidenceDrivers: aiStock.confidenceDrivers || [],
        summary: aiStock.summary || `${s.companyName} is trading at $${s.currentPrice}.`,
        keyPoints: aiStock.keyPoints || [],
        risks: aiStock.risks || [],
        opportunities: aiStock.opportunities || [],
        taxConsiderations: aiStock.taxConsiderations || `${s.isLongTerm ? "Long-term" : "Short-term"} capital gains apply at ~${s.taxRate}%.`,
        scenarioAnalysis: aiStock.scenarioAnalysis || {
          bull: { price: s.currentPrice * 1.3, thesis: "Strong growth scenario" },
          base: { price: s.currentPrice * 1.1, thesis: "Moderate growth scenario" },
          bear: { price: s.currentPrice * 0.8, thesis: "Downside risk scenario" },
        },
      };
    }

    return {
      ...baseResult,
      recommendation: s.gainPercent > 15 ? "hold" : s.gainPercent > 5 ? "buy" : s.gainPercent < -30 ? "sell" : s.gainPercent < -10 ? "trim" : "hold",
      confidence: 0.5,
      confidenceDrivers: ["Based on price performance only (AI unavailable)"],
      summary: `${s.companyName} at $${s.currentPrice}, ${s.gainPercent > 0 ? "gain" : "loss"} of ${Math.abs(s.gainPercent).toFixed(1)}%. ${s.isLongTerm ? "Long-term" : "Short-term"} holding.`,
      keyPoints: [
        `Price: $${s.currentPrice} vs cost $${s.purchasePrice}`,
        `Weight: ${s.portfolioWeight.toFixed(1)}%`,
        `Held ${s.holdingPeriodDays} days (${s.isLongTerm ? "long-term" : "short-term"})`,
      ],
      risks: ["Market volatility risk", "Concentration risk"],
      opportunities: ["Long-term growth potential", "Dollar-cost averaging opportunity"],
      taxConsiderations: `${s.isLongTerm ? "Long-term" : "Short-term"} capital gains at ~${s.taxRate}%. ${s.gain > 0 ? `Estimated tax: $${s.estimatedTaxOnSale}` : "Loss can offset other gains."}`,
      scenarioAnalysis: {
        bull: { price: parseFloat((s.currentPrice * 1.3).toFixed(2)), thesis: "Strong growth scenario" },
        base: { price: parseFloat((s.currentPrice * 1.1).toFixed(2)), thesis: "Moderate growth" },
        bear: { price: parseFloat((s.currentPrice * 0.8).toFixed(2)), thesis: "Downside risk" },
      },
    };
  });

  const defaultInsights = {
    overallStrategy: `Portfolio of ${positions.length} positions valued at $${totalValue.toFixed(2)} with ${totalGainPercent.toFixed(1)}% total return. ${investorCtx.riskTolerance === "conservative" ? "Consider shifting toward more defensive positions." : "Maintain growth-oriented allocation."}`,
    concentrationRisk: positions.length < 5 ? "Highly concentrated. Diversify across sectors." : "Moderate diversification across positions.",
    sectorExposure: "Concentrated in technology. Consider adding healthcare, consumer staples, or financials.",
    riskAssessment: `Portfolio beta: ${riskMetrics.portfolioBeta}. Average correlation: ${riskMetrics.avgCorrelation}. ${riskMetrics.portfolioBeta > 1.2 ? "Higher than market volatility." : "Moderate market sensitivity."}`,
    benchmarkAnalysis: `S&P 500 returned ${benchmark.returnPercent}% over 1 year. Portfolio ${totalGainPercent > benchmark.returnPercent ? "outperformed" : "underperformed"} by ${Math.abs(totalGainPercent - benchmark.returnPercent).toFixed(1)}%.`,
    taxStrategy: "Consider harvesting losses from underperformers to offset gains. Long-term holdings benefit from lower capital gains rates.",
    topPerformers: stockDataForPrompt.filter(s => s.gainPercent > 0).sort((a, b) => b.gainPercent - a.gainPercent).slice(0, 3).map(s => s.symbol),
    underperformers: stockDataForPrompt.filter(s => s.gainPercent < 0).sort((a, b) => a.gainPercent - b.gainPercent).slice(0, 3).map(s => s.symbol),
    actionItems: [
      ...stockDataForPrompt.filter(s => s.portfolioWeight > 25).map(s => `Trim ${s.symbol} (${s.portfolioWeight.toFixed(1)}% weight) to reduce concentration`),
      ...stockDataForPrompt.filter(s => s.gainPercent > 100).map(s => `Consider taking partial profits on ${s.symbol} (+${s.gainPercent.toFixed(0)}% gain)`),
      ...stockDataForPrompt.filter(s => s.gainPercent < -20 && !s.isLongTerm).map(s => `Review ${s.symbol} for tax-loss harvesting (${s.gainPercent.toFixed(1)}% loss, short-term)`),
    ],
  };

  const portfolioInsights = aiResult?.portfolioInsights
    ? {
        overallStrategy: aiResult.portfolioInsights.overallStrategy || defaultInsights.overallStrategy,
        concentrationRisk: aiResult.portfolioInsights.concentrationRisk || defaultInsights.concentrationRisk,
        sectorExposure: aiResult.portfolioInsights.sectorExposure || defaultInsights.sectorExposure,
        riskAssessment: aiResult.portfolioInsights.riskAssessment || defaultInsights.riskAssessment,
        benchmarkAnalysis: aiResult.portfolioInsights.benchmarkAnalysis || defaultInsights.benchmarkAnalysis,
        taxStrategy: aiResult.portfolioInsights.taxStrategy || defaultInsights.taxStrategy,
        topPerformers: aiResult.portfolioInsights.topPerformers || defaultInsights.topPerformers,
        underperformers: aiResult.portfolioInsights.underperformers || defaultInsights.underperformers,
        actionItems: aiResult.portfolioInsights.actionItems || defaultInsights.actionItems,
      }
    : defaultInsights;

  return {
    generatedAt: new Date().toISOString(),
    portfolio: {
      totalValue: parseFloat(totalValue.toFixed(2)),
      totalCostBasis: parseFloat(totalCostBasis.toFixed(2)),
      totalGain: parseFloat(totalGain.toFixed(2)),
      totalGainPercent: parseFloat(totalGainPercent.toFixed(2)),
      positionCount: positions.length,
    },
    investorProfile: investorCtx,
    benchmark: {
      spyReturn: benchmark.returnPercent,
      portfolioAlpha: parseFloat((totalGainPercent - benchmark.returnPercent).toFixed(2)),
    },
    riskMetrics: {
      portfolioBeta: riskMetrics.portfolioBeta,
      avgCorrelation: riskMetrics.avgCorrelation,
      highCorrelationWarnings: riskMetrics.highCorrelationWarnings,
      topCorrelations: riskMetrics.correlationPairs.slice(0, 5),
    },
    globalNews: globalNews.slice(0, 10).map(n => ({
      title: n.title,
      source: n.source,
      publishedAt: n.publishedAt,
      url: n.url,
    })),
    stockAnalyses,
    portfolioInsights,
    stockDataForPrompt,
  };
}

export async function generateTechInsights(positions: Position[]) {
  const positionData: Array<{ position: Position; quote: any | null; metrics: any }> = [];
  const batchSize = 3;
  for (let i = 0; i < positions.length; i += batchSize) {
    const batch = positions.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async (pos) => {
        let quote = null;
        let metrics: any = {};
        try { quote = await getStockQuote(pos.ticker); } catch {}
        try { metrics = await getEnhancedMetrics(pos.ticker); } catch {}
        return { position: pos, quote, metrics };
      })
    );
    positionData.push(...results);
    if (i + batchSize < positions.length) {
      await new Promise(r => setTimeout(r, 200));
    }
  }

  const totalValue = positionData.reduce((sum, pd) => {
    const price = pd.quote?.currentPrice ?? pd.position.currentPrice;
    return sum + price * pd.position.shares;
  }, 0);

  const holdingSummary = positionData.map(pd => {
    const currentPrice = pd.quote?.currentPrice ?? pd.position.currentPrice;
    const marketValue = currentPrice * pd.position.shares;
    const costBasis = pd.position.purchasePrice * pd.position.shares;
    const gain = marketValue - costBasis;
    const gainPercent = costBasis > 0 ? (gain / costBasis) * 100 : 0;
    const weight = totalValue > 0 ? (marketValue / totalValue) * 100 : 0;
    return `${pd.position.ticker} (${pd.quote?.companyName ?? pd.position.companyName}):
  ${pd.position.shares} shares, Avg Cost: $${pd.position.purchasePrice}, Current: $${currentPrice}
  Gain: ${gainPercent.toFixed(1)}%, Weight: ${weight.toFixed(1)}%, Market Cap: $${pd.quote?.marketCap ? (pd.quote.marketCap / 1e9).toFixed(1) + "B" : "N/A"}
  Fwd P/E: ${pd.metrics?.forwardPE ?? "N/A"}, P/S: ${pd.metrics?.priceToSales ?? "N/A"}, EPS Growth: ${pd.metrics?.epsGrowth ?? "N/A"}%, Rev Growth: ${pd.metrics?.revenueGrowthQuarterlyYoy ?? "N/A"}%, Beta: ${pd.metrics?.beta ?? "N/A"}`;
  }).join("\n\n");

  let techGlobalNews: { title: string; source: string }[] = [];
  try { techGlobalNews = await getGlobalNews(); } catch {}
  const techMacroCtx = techGlobalNews.length > 0
    ? techGlobalNews.slice(0, 10).map(n => `- [${n.source}] ${n.title}`).join("\n")
    : "No major global news available.";

  const prompt = `You are a veteran technology industry insider and analyst with 20+ years in Silicon Valley. You've worked at major tech companies, invested in pre-IPO startups, and have deep connections across the industry. You follow product launches, developer ecosystems, enterprise adoption trends, and competitive dynamics obsessively.

CURRENT GLOBAL & MACRO NEWS (factor geopolitical events, conflicts, economic shifts, and market trends into your insider takes and recommendations):
${techMacroCtx}

This investor holds the following tech-heavy portfolio:

CURRENT HOLDINGS:
${holdingSummary}

Total Portfolio Value: $${totalValue.toFixed(2)}

Provide your analysis as JSON with this exact structure:
{
  "insiderVerdict": "3-5 sentence overall take on the portfolio from a tech insider perspective. Be opinionated. Reference specific product cycles, competitive threats, AI adoption curves, cloud trends, or enterprise spending patterns. Talk like someone who's been in the trenches.",
  "holdingInsights": [
    {
      "symbol": "TICKER",
      "insiderTake": "2-3 sentence insider perspective on this company. Reference specific products, leadership, competitive positioning, developer sentiment, enterprise deals, or upcoming catalysts that Wall Street might miss.",
      "catalysts": ["2-3 upcoming catalysts or risks that insiders are watching"],
      "insiderSentiment": "bullish" | "cautious" | "bearish",
      "oneLineVerdict": "A punchy one-liner summary like 'Cloud king with AI tailwinds' or 'Legacy giant struggling to pivot'"
    }
  ],
  "stockRecommendations": [
    {
      "symbol": "TICKER",
      "companyName": "Full company name",
      "currentPrice": approximate current price,
      "whyBuy": "3-4 sentence thesis on why this stock is worth buying. Focus on technology moats, TAM expansion, competitive advantages, and what insiders know that the market hasn't priced in yet.",
      "catalysts": ["2-3 specific upcoming catalysts"],
      "risks": ["1-2 key risks"],
      "category": "AI & ML" | "Cloud & SaaS" | "Cybersecurity" | "Semiconductors" | "Fintech" | "Developer Tools" | "Consumer Tech" | "Enterprise Software",
      "conviction": "high" | "medium"
    }
  ],
  "trendWatchlist": [
    {
      "trend": "Name of emerging tech trend",
      "description": "1-2 sentence description of why this matters for investors",
      "relevantStocks": ["TICKER1", "TICKER2"]
    }
  ]
}

IMPORTANT INSTRUCTIONS:
- Recommend 5-7 stocks to BUY that are NOT already in the portfolio. Focus on high-quality tech companies with strong competitive moats.
- Mix between large-cap proven winners and high-growth mid-caps
- Be specific about WHY each recommendation matters from a technology perspective (not just financials)
- Include 3-4 tech trends to watch with relevant stock plays
- Be opinionated and contrarian where warranted - don't just echo consensus
- Reference real products, real competitive dynamics, real industry trends
- Respond with ONLY valid JSON`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You are a veteran Silicon Valley technology insider and investment analyst. You combine deep technical knowledge with investment acumen. You know which products are gaining developer mindshare, which enterprise contracts are being signed, and which competitive moats are widening or eroding. You speak with conviction and specificity. Always respond with valid JSON only.",
      },
      { role: "user", content: prompt },
    ],
    max_tokens: 6000,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    console.error("Tech insights AI returned null content, finish_reason:", response.choices[0]?.finish_reason);
    return null;
  }

  const aiResult = JSON.parse(content);

  return {
    generatedAt: new Date().toISOString(),
    insiderVerdict: aiResult.insiderVerdict || "Analysis unavailable.",
    holdingInsights: (aiResult.holdingInsights || []).map((h: any) => ({
      symbol: h.symbol,
      insiderTake: h.insiderTake || "",
      catalysts: h.catalysts || [],
      insiderSentiment: h.insiderSentiment || "cautious",
      oneLineVerdict: h.oneLineVerdict || "",
    })),
    stockRecommendations: (aiResult.stockRecommendations || []).map((r: any) => ({
      symbol: r.symbol,
      companyName: r.companyName || r.symbol,
      currentPrice: r.currentPrice || 0,
      whyBuy: r.whyBuy || "",
      catalysts: r.catalysts || [],
      risks: r.risks || [],
      category: r.category || "Enterprise Software",
      conviction: r.conviction || "medium",
    })),
    trendWatchlist: (aiResult.trendWatchlist || []).map((t: any) => ({
      trend: t.trend,
      description: t.description || "",
      relevantStocks: t.relevantStocks || [],
    })),
  };
}

export async function generateRebalanceSuggestions(
  positions: Position[],
  investorCtx: InvestorProfile
) {
  const totalValue = positions.reduce((sum, p) => sum + p.shares * p.currentPrice, 0);

  const holdingsSummary = positions.map((p) => {
    const marketValue = p.shares * p.currentPrice;
    const allocation = totalValue > 0 ? (marketValue / totalValue) * 100 : 0;
    return `${p.ticker} (${p.companyName}): ${p.shares} shares, Current Price: $${p.currentPrice}, Market Value: $${marketValue.toFixed(2)}, Allocation: ${allocation.toFixed(1)}%`;
  }).join("\n");

  let rebalGlobalNews: { title: string; source: string }[] = [];
  try { rebalGlobalNews = await getGlobalNews(); } catch {}
  const rebalMacroCtx = rebalGlobalNews.length > 0
    ? rebalGlobalNews.slice(0, 10).map(n => `- [${n.source}] ${n.title}`).join("\n")
    : "No major global news available.";

  const prompt = `You are a portfolio rebalancing advisor. Analyze this portfolio and suggest rebalancing actions based on the investor's profile, diversification best practices, and current global events.

CURRENT GLOBAL & MACRO NEWS (consider geopolitical events, conflicts, and economic trends when recommending allocations):
${rebalMacroCtx}

INVESTOR PROFILE:
Risk Tolerance: ${investorCtx.riskTolerance}
Investment Horizon: ${investorCtx.investmentHorizon}
Goals: ${investorCtx.goals}

CURRENT PORTFOLIO (Total Value: $${totalValue.toFixed(2)}):
${holdingsSummary}

Provide rebalancing suggestions as JSON with this exact structure:
{
  "suggestions": [
    {
      "ticker": "SYMBOL",
      "action": "buy" | "sell" | "reduce" | "hold" | "increase",
      "currentAllocation": current percentage as number,
      "targetAllocation": recommended percentage as number,
      "reason": "Brief explanation of why this change is recommended"
    }
  ],
  "summary": "2-3 sentence overall summary of the rebalancing recommendations",
  "targetAllocations": {
    "Technology": target percentage,
    "Healthcare": target percentage,
    ...other sectors as appropriate
  }
}

INSTRUCTIONS:
- Include a suggestion for EVERY position in the portfolio
- Consider sector diversification, position concentration, and the investor's risk tolerance
- For ${investorCtx.riskTolerance} risk tolerance with ${investorCtx.investmentHorizon}-term horizon and ${investorCtx.goals} goals, recommend appropriate allocations
- Actions should be: "buy" (add more), "increase" (slightly add), "hold" (keep as-is), "reduce" (trim position), "sell" (exit position)
- targetAllocations should show ideal sector-level allocation percentages that sum to 100
- Be specific about why each change is recommended
- Respond with ONLY valid JSON`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You are a portfolio rebalancing advisor. Provide clear, actionable rebalancing suggestions based on modern portfolio theory and diversification principles. Always respond with valid JSON only.",
      },
      { role: "user", content: prompt },
    ],
    max_tokens: 3000,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    return {
      suggestions: [],
      summary: "Unable to generate rebalancing suggestions at this time.",
      targetAllocations: {},
    };
  }

  const result = JSON.parse(content);
  return {
    suggestions: result.suggestions || [],
    summary: result.summary || "No summary available.",
    targetAllocations: result.targetAllocations || {},
  };
}
