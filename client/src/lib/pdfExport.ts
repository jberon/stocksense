import jsPDF from "jspdf";
import type { PortfolioAnalysisResponse, StockAnalysis, NewsArticleRef } from "@/components/analysis/types";

const MARGIN = 16;
const PAGE_WIDTH = 210;
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;

const CHART_COLORS: [number, number, number][] = [
  [59, 130, 246],
  [16, 185, 129],
  [245, 158, 11],
  [239, 68, 68],
  [139, 92, 246],
  [236, 72, 153],
  [20, 184, 166],
  [249, 115, 22],
  [99, 102, 241],
];

const REC_COLORS: Record<string, [number, number, number]> = {
  buy: [22, 163, 74],
  hold: [202, 138, 4],
  trim: [249, 115, 22],
  sell: [220, 38, 38],
};

const SENTIMENT_COLORS: Record<string, [number, number, number]> = {
  positive: [22, 163, 74],
  negative: [220, 38, 38],
  neutral: [150, 150, 150],
};

function addPageIfNeeded(doc: jsPDF, y: number, needed: number = 16): number {
  if (y + needed > 284) {
    doc.addPage();
    return MARGIN;
  }
  return y;
}

function sectionTitle(doc: jsPDF, title: string, y: number): number {
  y = addPageIfNeeded(doc, y, 10);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text(title, MARGIN, y);
  y += 1;
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.15);
  doc.line(MARGIN, y, MARGIN + CONTENT_WIDTH, y);
  return y + 3;
}

function wrappedText(doc: jsPDF, text: string, y: number, opts: { fontSize?: number; bold?: boolean; color?: [number, number, number]; maxWidth?: number; x?: number } = {}): number {
  const { fontSize = 7, bold = false, color = [50, 50, 50], maxWidth = CONTENT_WIDTH, x = MARGIN } = opts;
  doc.setFontSize(fontSize);
  doc.setFont("helvetica", bold ? "bold" : "normal");
  doc.setTextColor(...color);
  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, x, y);
  return y + lines.length * (fontSize * 0.4) + 0.5;
}

function kvRow(doc: jsPDF, label: string, value: string, x: number, y: number, labelWidth: number = 24): void {
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);
  doc.text(label, x, y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text(value, x + labelWidth, y);
}

function drawDonutChart(
  doc: jsPDF,
  centerX: number,
  centerY: number,
  outerRadius: number,
  innerRadius: number,
  slices: { value: number; color: [number, number, number]; label: string }[]
): void {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  if (total === 0) return;
  let startAngle = -Math.PI / 2;
  const segs = 60;
  for (const slice of slices) {
    const sweep = (slice.value / total) * 2 * Math.PI;
    doc.setFillColor(...slice.color);
    doc.setDrawColor(...slice.color);
    doc.setLineWidth(0.1);
    for (let i = 0; i < segs; i++) {
      const a1 = startAngle + (sweep * i) / segs;
      const a2 = startAngle + (sweep * (i + 1)) / segs;
      const ox1 = centerX + outerRadius * Math.cos(a1);
      const oy1 = centerY + outerRadius * Math.sin(a1);
      const ox2 = centerX + outerRadius * Math.cos(a2);
      const oy2 = centerY + outerRadius * Math.sin(a2);
      const ix1 = centerX + innerRadius * Math.cos(a1);
      const iy1 = centerY + innerRadius * Math.sin(a1);
      const ix2 = centerX + innerRadius * Math.cos(a2);
      const iy2 = centerY + innerRadius * Math.sin(a2);
      doc.triangle(ox1, oy1, ox2, oy2, ix1, iy1, "F");
      doc.triangle(ox2, oy2, ix2, iy2, ix1, iy1, "F");
    }
    startAngle += sweep;
  }
}

function drawPerfBar(doc: jsPDF, x: number, y: number, w: number, h: number, val: number, maxAbs: number, color: [number, number, number]): void {
  const cx = x + w / 2;
  const maxW = w / 2 - 2;
  const bw = Math.abs(val / maxAbs) * maxW;
  doc.setFillColor(245, 245, 245);
  doc.roundedRect(x, y, w, h, 1, 1, "F");
  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.1);
  doc.line(cx, y, cx, y + h);
  doc.setFillColor(...color);
  if (val >= 0) doc.roundedRect(cx + 1, y + 0.8, bw, h - 1.6, 0.8, 0.8, "F");
  else doc.roundedRect(cx - 1 - bw, y + 0.8, bw, h - 1.6, 0.8, 0.8, "F");
}

function getMostImpactfulNews(articles: NewsArticleRef[]): NewsArticleRef | null {
  if (!articles || articles.length === 0) return null;
  return articles.reduce((best, a) => Math.abs(a.sentimentScore) > Math.abs(best.sentimentScore) ? a : best, articles[0]);
}

const fmt = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const fmtK = (n: number) => n >= 10000 ? `$${(n / 1000).toFixed(1)}k` : fmt(n);
const pct = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function exportPortfolioAnalysisPDF(data: PortfolioAnalysisResponse): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, PAGE_WIDTH, 24, "F");
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text("Josh's Tech Investments Hub", MARGIN, 12);
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(180, 190, 210);
  doc.text("Portfolio Analysis Report", MARGIN, 18);
  doc.setFontSize(6);
  doc.text(`${new Date(data.generatedAt).toLocaleString()}`, PAGE_WIDTH - MARGIN - 40, 18);

  let y = 30;

  const horizonMap: Record<string, string> = { short: "1-2yr", medium: "3-7yr", long: "8+yr" };
  const profile = data.investorProfile;
  const sortedByWeight = [...data.stockAnalyses].sort((a, b) => b.portfolioWeight - a.portfolioWeight);

  if (sortedByWeight.length === 0) {
    y = wrappedText(doc, "No positions to analyze.", y);
    addDisclaimer(doc);
    doc.save("Josh-Tech-Investments-Analysis.pdf");
    return;
  }

  const colL = MARGIN;
  const colR = MARGIN + CONTENT_WIDTH * 0.52;

  y = sectionTitle(doc, "Overview", y);

  const gainColor: [number, number, number] = data.portfolio.totalGain >= 0 ? [22, 163, 74] : [220, 38, 38];

  kvRow(doc, "Value", fmt(data.portfolio.totalValue), colL, y, 14);
  if (profile) kvRow(doc, "Profile", `${profile.ageBracket || "?"} · ${cap(profile.riskTolerance)} · ${horizonMap[profile.investmentHorizon] || profile.investmentHorizon} · ${cap(profile.goals || "growth")}`, colR, y, 14);
  y += 3.5;

  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);
  doc.text("Return", colL, y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...gainColor);
  doc.text(`${fmt(data.portfolio.totalGain)} (${pct(data.portfolio.totalGainPercent)})`, colL + 14, y);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);
  doc.text("Alpha", colR, y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text(`${pct(data.benchmark.portfolioAlpha)} vs S&P`, colR + 14, y);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);
  const betaX = colR + 55;
  doc.text("β", betaX, y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text(data.riskMetrics.portfolioBeta.toFixed(2), betaX + 4, y);
  y += 5;

  const chartCX = MARGIN + 26;
  const chartCY = y + 17;
  const outerR = 16;
  const innerR = 9;

  const slices = sortedByWeight.map((s, i) => ({
    value: s.portfolioWeight,
    color: CHART_COLORS[i % CHART_COLORS.length],
    label: s.symbol,
  }));
  drawDonutChart(doc, chartCX, chartCY, outerR, innerR, slices);
  doc.setFontSize(5.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text(fmtK(data.portfolio.totalValue), chartCX, chartCY + 1, { align: "center" });

  const legX = MARGIN + 50;
  let legY = y + 1;
  for (let i = 0; i < sortedByWeight.length; i++) {
    const s = sortedByWeight[i];
    const c = CHART_COLORS[i % CHART_COLORS.length];
    doc.setFillColor(...c);
    doc.roundedRect(legX, legY - 1.8, 2.5, 2.5, 0.4, 0.4, "F");
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 30, 30);
    doc.text(s.symbol, legX + 4, legY);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(`${s.portfolioWeight.toFixed(1)}%`, legX + 16, legY);
    doc.text(fmtK(s.marketValue), legX + 26, legY);
    legY += 3.6;
  }

  const perfX = MARGIN + CONTENT_WIDTH * 0.55;
  const perfW = CONTENT_WIDTH * 0.45;
  const maxAbsGain = Math.max(...data.stockAnalyses.map(s => Math.abs(s.gainPercent)), 1);
  const sortedByGain = [...data.stockAnalyses].sort((a, b) => b.gainPercent - a.gainPercent);
  const perfBarHeight = 4;
  const maxPerfBars = Math.min(sortedByGain.length, Math.floor((284 - y - 6) / perfBarHeight));
  const perfStocks = sortedByGain.slice(0, maxPerfBars);
  let perfY = y + 1;

  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(120, 120, 120);
  doc.text("PERFORMANCE", perfX, perfY - 1);
  perfY += 1;

  for (const s of perfStocks) {
    doc.setFontSize(6);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 30, 30);
    doc.text(s.symbol, perfX, perfY + 2.5);
    const barX = perfX + 14;
    const barW = perfW - 14;
    const bc: [number, number, number] = s.gainPercent >= 0 ? [22, 163, 74] : [220, 38, 38];
    drawPerfBar(doc, barX, perfY, barW, 3.5, s.gainPercent, maxAbsGain, bc);
    doc.setFontSize(5);
    doc.setFont("helvetica", "normal");
    const label = `${pct(s.gainPercent)}`;
    if (s.gainPercent >= 0) {
      const lx = barX + barW / 2 + (s.gainPercent / maxAbsGain) * (barW / 2 - 2) + 1.5;
      doc.setTextColor(22, 163, 74);
      doc.text(label, Math.min(lx, barX + barW - 12), perfY + 2.5);
    } else {
      const lx = barX + barW / 2 - (Math.abs(s.gainPercent) / maxAbsGain) * (barW / 2 - 2) - 1.5;
      doc.setTextColor(220, 38, 38);
      doc.text(label, Math.max(lx - 10, barX), perfY + 2.5);
    }
    perfY += 4;
  }

  y = Math.max(chartCY + outerR + 4, perfY + 2);

  const recGroups: Record<string, { tickers: string[]; totalValue: number; color: [number, number, number]; label: string; desc: string }> = {
    buy: { tickers: [], totalValue: 0, color: [22, 163, 74], label: "BUY", desc: "Story intact, price right" },
    hold: { tickers: [], totalValue: 0, color: [202, 138, 4], label: "HOLD", desc: "Watching price" },
    trim: { tickers: [], totalValue: 0, color: [249, 115, 22], label: "TRIM", desc: "Reduce exposure" },
    sell: { tickers: [], totalValue: 0, color: [220, 38, 38], label: "SELL", desc: "Move on" },
  };
  data.stockAnalyses.forEach(s => {
    const g = recGroups[s.recommendation];
    if (g) { g.tickers.push(s.symbol); g.totalValue += s.marketValue; }
  });
  const active = Object.values(recGroups).filter(g => g.tickers.length > 0);

  y = sectionTitle(doc, "Action Plan", y);
  for (const g of active) {
    y = addPageIfNeeded(doc, y, 7);
    doc.setFillColor(...g.color);
    doc.roundedRect(MARGIN, y - 2, 1.5, 6, 0.3, 0.3, "F");
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...g.color);
    doc.text(g.label, MARGIN + 3.5, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(140, 140, 140);
    doc.text(g.desc, MARGIN + 3.5 + doc.getTextWidth(g.label) + 2, y);
    y += 3;
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(50, 50, 50);
    const vt = fmtK(g.totalValue);
    const vtW = doc.getTextWidth(vt) + 4;
    const tickerStr = g.tickers.join("  ·  ");
    const tickerMaxW = CONTENT_WIDTH - 8 - vtW;
    const tickerLines = doc.splitTextToSize(tickerStr, tickerMaxW) as string[];
    doc.text(tickerLines, MARGIN + 3.5, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(vt, PAGE_WIDTH - MARGIN - doc.getTextWidth(vt), y);
    y += Math.max(tickerLines.length * 3, 3) + 1;
  }
  y += 1;

  y = sectionTitle(doc, "Stock Analysis", y);

  for (const stock of sortedByWeight) {
    const summaryLines = doc.splitTextToSize(stock.summary || "", CONTENT_WIDTH - 6) as string[];
    const hasNews = getMostImpactfulNews(stock.newsArticles) !== null;
    const cardHeight = 14 + summaryLines.length * 2.8 + (hasNews ? 3 : 0) + 4;
    y = addPageIfNeeded(doc, y, cardHeight);

    const recColor = REC_COLORS[stock.recommendation] || [100, 100, 100];
    doc.setFillColor(...recColor);
    doc.roundedRect(MARGIN, y - 1, 1.2, cardHeight - 2, 0.3, 0.3, "F");

    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 30, 30);
    doc.text(`${stock.symbol}`, MARGIN + 4, y);
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(stock.companyName, MARGIN + 4 + doc.getTextWidth(stock.symbol) + 2, y);

    const rec = (stock.recommendation || "").toUpperCase();
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...recColor);
    const recText = `${rec} ${(stock.confidence * 100).toFixed(0)}%`;
    doc.text(recText, PAGE_WIDTH - MARGIN - doc.getTextWidth(recText), y);
    y += 3.5;

    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    const gc: [number, number, number] = stock.gain >= 0 ? [22, 163, 74] : [220, 38, 38];
    doc.setTextColor(80, 80, 80);
    const mVal = fmtK(stock.marketValue);
    doc.text(mVal, MARGIN + 4, y);
    let mx = MARGIN + 4 + doc.getTextWidth(mVal) + 2;
    doc.setTextColor(...gc);
    doc.setFont("helvetica", "bold");
    const mGain = `${pct(stock.gainPercent)}`;
    doc.text(mGain, mx, y);
    mx += doc.getTextWidth(mGain) + 2;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(`${stock.portfolioWeight.toFixed(1)}%`, mx, y);

    if (stock.scenarioAnalysis) {
      const tgt = `${fmt(stock.scenarioAnalysis.bear.price)} → ${fmt(stock.scenarioAnalysis.base.price)} → ${fmt(stock.scenarioAnalysis.bull.price)}`;
      doc.setTextColor(130, 130, 130);
      doc.text(tgt, PAGE_WIDTH - MARGIN - doc.getTextWidth(tgt), y);
    }
    y += 3;

    if (stock.summary) {
      doc.setFontSize(6.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(60, 60, 60);
      doc.text(summaryLines, MARGIN + 4, y);
      y += summaryLines.length * 2.8;
    }

    const topNews = getMostImpactfulNews(stock.newsArticles);
    if (topNews) {
      const sentColor = SENTIMENT_COLORS[topNews.sentiment] || [150, 150, 150];
      doc.setFillColor(...sentColor);
      doc.circle(MARGIN + 5, y - 0.6, 0.8, "F");
      doc.setFontSize(5.5);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(100, 100, 100);
      const maxNewsW = CONTENT_WIDTH - 10;
      const newsTitle = topNews.title.length > 100 ? topNews.title.slice(0, 97) + "..." : topNews.title;
      const pubDate = new Date(topNews.publishedAt);
      const diffH = Math.floor((Date.now() - pubDate.getTime()) / 3600000);
      const ago = diffH < 24 ? `${diffH}h` : `${Math.floor(diffH / 24)}d`;
      const newsStr = `${newsTitle}  ·  ${topNews.source} ${ago}`;
      const nLines = doc.splitTextToSize(newsStr, maxNewsW) as string[];
      doc.text(nLines[0], MARGIN + 7, y);
      y += 2.5;
    }

    y += 2;
  }

  y += 1;

  const insights = data.portfolioInsights;
  y = sectionTitle(doc, "Strategy", y);

  if (insights.overallStrategy) {
    y = wrappedText(doc, insights.overallStrategy, y, { fontSize: 6.5 });
    y += 1.5;
  }

  if (insights.actionItems && insights.actionItems.length > 0) {
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 30, 30);
    doc.text("Action Items", MARGIN, y);
    y += 3;
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(50, 50, 50);
    for (const item of insights.actionItems) {
      y = addPageIfNeeded(doc, y, 5);
      const lines = doc.splitTextToSize(item, CONTENT_WIDTH - 6) as string[];
      doc.setTextColor(150, 150, 150);
      doc.text("·", MARGIN + 2, y);
      doc.setTextColor(50, 50, 50);
      doc.text(lines, MARGIN + 5, y);
      y += lines.length * 2.8 + 1;
    }
  }
  y += 1.5;

  if (insights.taxStrategy) {
    y = addPageIfNeeded(doc, y, 8);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 30, 30);
    doc.text("Tax", MARGIN, y);
    y += 3;
    y = wrappedText(doc, insights.taxStrategy, y, { fontSize: 6.5 });
  }

  addDisclaimer(doc);
  doc.save("Josh-Tech-Investments-Analysis.pdf");
}

function addDisclaimer(doc: jsPDF): void {
  doc.setFontSize(5);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(170, 170, 170);
  const disclaimer = "For educational purposes only. Not financial advice. Consult a qualified advisor before making investment decisions.";
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.text(disclaimer, MARGIN, 292);
    doc.text(`${i}/${totalPages}`, PAGE_WIDTH - MARGIN - 5, 292);
  }
}
