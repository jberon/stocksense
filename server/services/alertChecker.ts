import { storage } from "../storage";
import { getStockQuote } from "./stockData";

const CHECK_INTERVAL = 60000;

export function startAlertChecker() {
  setInterval(async () => {
    try {
      const activeAlerts = await storage.getAllActiveAlerts();
      if (activeAlerts.length === 0) return;

      const tickerGroups = new Map<string, typeof activeAlerts>();
      for (const alert of activeAlerts) {
        const existing = tickerGroups.get(alert.ticker) || [];
        existing.push(alert);
        tickerGroups.set(alert.ticker, existing);
      }

      const entries = Array.from(tickerGroups.entries());
      for (const [ticker, alerts] of entries) {
        try {
          const quote = await getStockQuote(ticker);
          const currentPrice = quote.currentPrice;

          for (const alert of alerts) {
            let shouldTrigger = false;
            if (alert.direction === "above" && currentPrice >= alert.targetPrice) {
              shouldTrigger = true;
            } else if (alert.direction === "below" && currentPrice <= alert.targetPrice) {
              shouldTrigger = true;
            }

            if (shouldTrigger) {
              await storage.triggerAlert(alert.id);
              console.log(`Alert triggered: ${ticker} ${alert.direction} $${alert.targetPrice} (current: $${currentPrice})`);
            }
          }
        } catch (err: any) {
          console.warn(`Alert check failed for ${ticker}:`, err?.message);
        }
      }
    } catch (err) {
      console.error("Alert checker error:", err);
    }
  }, CHECK_INTERVAL);

  console.log("Alert checker started (checking every 60s)");
}
