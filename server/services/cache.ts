const MAX_CACHE_SIZE = 500;
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000;
const STALE_CACHE_TTL = 60 * 60 * 1000;

export function getCached<T>(key: string): T | null {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data as T;
  }
  return null;
}

export function getStaleCached<T>(key: string): T | null {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < STALE_CACHE_TTL) {
    return cached.data as T;
  }
  return null;
}

export function setCache(key: string, data: any, ttl?: number): void {
  const effectiveTimestamp = ttl
    ? Date.now() - CACHE_TTL + ttl
    : Date.now();
  cache.set(key, { data, timestamp: effectiveTimestamp });

  if (cache.size > MAX_CACHE_SIZE) {
    evictOldest(Math.floor(MAX_CACHE_SIZE * 0.2));
  }
}

export async function withCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: { useStaleOnError?: boolean; fallback?: T; ttl?: number } = {}
): Promise<T> {
  const cached = getCached<T>(key);
  if (cached) return cached;

  try {
    const data = await fetcher();
    setCache(key, data, options.ttl);
    return data;
  } catch (error) {
    if (options.useStaleOnError) {
      const stale = getStaleCached<T>(key);
      if (stale) return stale;
    }
    if (options.fallback !== undefined) return options.fallback;
    throw error;
  }
}

function evictOldest(count: number): void {
  const entries = [...cache.entries()]
    .sort((a, b) => a[1].timestamp - b[1].timestamp);
  for (let i = 0; i < Math.min(count, entries.length); i++) {
    cache.delete(entries[i][0]);
  }
}

function cleanupExpired(): void {
  const now = Date.now();
  for (const [key, entry] of cache.entries()) {
    if (now - entry.timestamp > STALE_CACHE_TTL) {
      cache.delete(key);
    }
  }
}

setInterval(cleanupExpired, 10 * 60 * 1000);
