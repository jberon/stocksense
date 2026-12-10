export const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY;
export const BASE_URL = "https://finnhub.io/api/v1";

const REQUEST_INTERVAL_MS = 1100;
let lastRequestTime = 0;
const requestQueue: Array<{
  resolve: (value: any) => void;
  reject: (reason: any) => void;
  endpoint: string;
  params: Record<string, string>;
}> = [];
let processing = false;

async function processQueue(): Promise<void> {
  if (processing) return;
  processing = true;

  while (requestQueue.length > 0) {
    const now = Date.now();
    const waitTime = Math.max(0, REQUEST_INTERVAL_MS - (now - lastRequestTime));
    if (waitTime > 0) {
      await new Promise(r => setTimeout(r, waitTime));
    }

    const item = requestQueue.shift();
    if (!item) break;

    try {
      const result = await executeRequest(item.endpoint, item.params);
      item.resolve(result);
    } catch (err) {
      item.reject(err);
    }

    lastRequestTime = Date.now();
  }

  processing = false;
}

async function executeRequest(endpoint: string, params: Record<string, string>): Promise<any> {
  const url = new URL(`${BASE_URL}${endpoint}`);
  url.searchParams.append("token", FINNHUB_API_KEY || "");
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.append(key, value);
  }

  const response = await fetch(url.toString());

  if (response.status === 429) {
    throw new Error("Rate limit reached. Please try again in a moment.");
  }
  if (!response.ok) {
    throw new Error(`Finnhub API error: ${response.status}`);
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(data.error);
  }

  return data;
}

export async function fetchFinnhub(endpoint: string, params: Record<string, string> = {}): Promise<any> {
  if (!FINNHUB_API_KEY) {
    throw new Error("Finnhub API key is not configured");
  }
  return new Promise((resolve, reject) => {
    requestQueue.push({ resolve, reject, endpoint, params });
    processQueue();
  });
}
