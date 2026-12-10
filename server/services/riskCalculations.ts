import { getCached, setCache } from "./cache";
import { getStockHistory } from "./yahooFinance";

export interface PortfolioRiskMetrics {
  portfolioBeta: number;
  correlationPairs: Array<{ stock1: string; stock2: string; correlation: number }>;
  avgCorrelation: number;
  highCorrelationWarnings: string[];
  volatility: Record<string, number>;
}

export function computeCorrelation(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len < 5) return 0;
  const aSlice = a.slice(-len);
  const bSlice = b.slice(-len);
  const meanA = aSlice.reduce((s, v) => s + v, 0) / len;
  const meanB = bSlice.reduce((s, v) => s + v, 0) / len;
  let cov = 0, varA = 0, varB = 0;
  for (let i = 0; i < len; i++) {
    const da = aSlice[i] - meanA;
    const db = bSlice[i] - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }
  const denom = Math.sqrt(varA * varB);
  return denom > 0 ? parseFloat((cov / denom).toFixed(3)) : 0;
}

function computeBeta(stockReturns: number[], marketReturns: number[]): number {
  const len = Math.min(stockReturns.length, marketReturns.length);
  if (len < 5) return 1;
  const sSlice = stockReturns.slice(-len);
  const mSlice = marketReturns.slice(-len);
  const meanS = sSlice.reduce((s, v) => s + v, 0) / len;
  const meanM = mSlice.reduce((s, v) => s + v, 0) / len;
  let cov = 0, varM = 0;
  for (let i = 0; i < len; i++) {
    cov += (sSlice[i] - meanS) * (mSlice[i] - meanM);
    varM += (mSlice[i] - meanM) ** 2;
  }
  return varM > 0 ? parseFloat((cov / varM).toFixed(2)) : 1;
}

export async function computePortfolioRisk(
  symbols: string[],
  weights: Record<string, number>
): Promise<PortfolioRiskMetrics> {
  const cacheKey = `portfolio_risk:${symbols.sort().join(",")}`;
  const cached = getCached<PortfolioRiskMetrics>(cacheKey);
  if (cached) return cached;

  try {
    const historyMap: Record<string, number[]> = {};
    const batchSize = 3;

    for (let i = 0; i < symbols.length; i += batchSize) {
      const batch = symbols.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map(async (sym) => {
          try {
            const history = await getStockHistory(sym, "3M");
            return { sym, history };
          } catch {
            return { sym, history: [] };
          }
        })
      );
      results.forEach(({ sym, history }) => {
        if (history.length > 5) {
          const returns: number[] = [];
          for (let j = 1; j < history.length; j++) {
            if (history[j - 1].close > 0) {
              returns.push((history[j].close - history[j - 1].close) / history[j - 1].close);
            }
          }
          historyMap[sym] = returns;
        }
      });
      if (i + batchSize < symbols.length) {
        await new Promise(r => setTimeout(r, 200));
      }
    }

    let spyReturns: number[] = [];
    try {
      const spyHistory = await getStockHistory("SPY", "3M");
      for (let j = 1; j < spyHistory.length; j++) {
        if (spyHistory[j - 1].close > 0) {
          spyReturns.push((spyHistory[j].close - spyHistory[j - 1].close) / spyHistory[j - 1].close);
        }
      }
    } catch {}

    const correlationPairs: Array<{ stock1: string; stock2: string; correlation: number }> = [];
    const symsWithData = symbols.filter(s => historyMap[s]);

    for (let i = 0; i < symsWithData.length; i++) {
      for (let j = i + 1; j < symsWithData.length; j++) {
        const corr = computeCorrelation(historyMap[symsWithData[i]], historyMap[symsWithData[j]]);
        correlationPairs.push({ stock1: symsWithData[i], stock2: symsWithData[j], correlation: corr });
      }
    }

    const avgCorrelation = correlationPairs.length > 0
      ? parseFloat((correlationPairs.reduce((s, p) => s + p.correlation, 0) / correlationPairs.length).toFixed(3))
      : 0;

    const highCorrelationWarnings = correlationPairs
      .filter(p => p.correlation > 0.8)
      .map(p => `${p.stock1} and ${p.stock2} are highly correlated (${p.correlation})`);

    const volatility: Record<string, number> = {};
    for (const sym of symsWithData) {
      const returns = historyMap[sym];
      const mean = returns.reduce((s, v) => s + v, 0) / returns.length;
      const variance = returns.reduce((s, v) => s + (v - mean) ** 2, 0) / returns.length;
      volatility[sym] = parseFloat((Math.sqrt(variance) * Math.sqrt(252) * 100).toFixed(1));
    }

    let portfolioBeta = 1;
    if (spyReturns.length > 5) {
      let weightedBeta = 0;
      for (const sym of symsWithData) {
        const beta = computeBeta(historyMap[sym], spyReturns);
        weightedBeta += beta * (weights[sym] || 1 / symbols.length);
      }
      portfolioBeta = parseFloat(weightedBeta.toFixed(2));
    }

    const result: PortfolioRiskMetrics = {
      portfolioBeta,
      correlationPairs: correlationPairs.sort((a, b) => b.correlation - a.correlation).slice(0, 10),
      avgCorrelation,
      highCorrelationWarnings,
      volatility,
    };

    setCache(cacheKey, result);
    return result;
  } catch (error) {
    console.warn("Portfolio risk computation failed:", error);
    return {
      portfolioBeta: 1,
      correlationPairs: [],
      avgCorrelation: 0,
      highCorrelationWarnings: [],
      volatility: {},
    };
  }
}
