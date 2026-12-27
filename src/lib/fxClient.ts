import { logger } from "./logger";

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

export type FxRate = {
  rate: number;
  asOf: string;
  /** Where the rate came from: provider name, or "fallback" for env/static. */
  source: string;
  /** True when this is the rate on the requested (transaction) date. */
  historical?: boolean;
};

type FxRateCacheEntry = {
  rate: FxRate;
  expiresAt: number;
};

/* ------------------------------------------------------------------ */
/*  Cache interface (abstracts in-memory vs Redis/KV)                 */
/* ------------------------------------------------------------------ */

export interface FxCache {
  get(key: string): FxRateCacheEntry | null;
  set(key: string, entry: FxRateCacheEntry): void;
}

class InMemoryFxCache implements FxCache {
  private store = new Map<string, FxRateCacheEntry>();

  get(key: string): FxRateCacheEntry | null {
    return this.store.get(key) ?? null;
  }

  set(key: string, entry: FxRateCacheEntry): void {
    this.store.set(key, entry);
  }
}

/* ------------------------------------------------------------------ */
/*  Configuration (env-driven with static defaults)                   */
/* ------------------------------------------------------------------ */

const STATIC_AS_OF = "2026-06-01T00:00:00Z";

const USD_TO_INR_FALLBACK = Number(process.env.FALLBACK_USD_TO_INR) || 83.2;
const XLM_TO_USD_FALLBACK = Number(process.env.FALLBACK_XLM_TO_USD) || 0.12;
const CACHE_TTL_MS = Number(process.env.FX_CACHE_TTL_MS) || 10 * 60 * 1000;

const USD_PEGGED_ASSETS = new Set(["USDC", "USDT", "BUSD", "USDP"]);

/** Providers are tried in order; first valid rate wins. */
const COINBASE_XLM_USD = "https://api.coinbase.com/v2/prices/XLM-USD/spot";
const COINGECKO_XLM = "https://api.coingecko.com/api/v3/simple/price?ids=stellar&vs_currencies=usd";
const ER_API_USD = "https://open.er-api.com/v6/latest/USD";

/* ------------------------------------------------------------------ */
/*  Default cache instance (injectable per-call for tests)            */
/* ------------------------------------------------------------------ */

const defaultCache = new InMemoryFxCache();

/* ------------------------------------------------------------------ */
/*  Cache helpers                                                     */
/* ------------------------------------------------------------------ */

const getCachedRate = (entry?: FxRateCacheEntry | null): FxRate | null => {
  if (!entry) {
    return null;
  }

  if (Date.now() >= entry.expiresAt) {
    return null;
  }

  return entry.rate;
};

const makeCacheEntry = (rate: FxRate): FxRateCacheEntry => ({
  rate,
  expiresAt: Date.now() + CACHE_TTL_MS,
});

/**
 * Only live provider rates are cached. Fallback (stale, env/static) rates
 * must never be cached — otherwise a transient outage poisons the cache
 * for the full TTL and every receipt shows a wrong, silently-old rate.
 */
const cacheIfLive = (cache: FxCache, key: string, rate: FxRate): FxRate => {
  if (rate.source !== "fallback") {
    cache.set(key, makeCacheEntry(rate));
  }
  return rate;
};

/* ------------------------------------------------------------------ */
/*  Network helper                                                    */
/* ------------------------------------------------------------------ */

async function fetchWithTimeout(url: string, timeoutMs = 3000): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

function isValidRate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/* ------------------------------------------------------------------ */
/*  Public helpers                                                    */
/* ------------------------------------------------------------------ */

export function isUsdPeggedAsset(assetCode: string): boolean {
  return USD_PEGGED_ASSETS.has(assetCode.toUpperCase());
}

/* ------------------------------------------------------------------ */
/*  Core fetch functions (injectable cache)                           */
/* ------------------------------------------------------------------ */

export async function getUsdToInr(cache: FxCache = defaultCache): Promise<FxRate> {
  const CACHE_KEY = "USD_TO_INR";
  const cached = getCachedRate(cache.get(CACHE_KEY));

  if (cached) {
    return cached;
  }

  try {
    const res = await fetchWithTimeout(ER_API_USD);
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    const data = await res.json();
    const rateVal = data.rates?.INR;
    if (!isValidRate(rateVal)) {
      throw new Error("Invalid INR rate returned from API");
    }
    const rate: FxRate = {
      rate: rateVal,
      asOf: new Date().toISOString(),
      source: "ExchangeRate-API",
    };
    return cacheIfLive(cache, CACHE_KEY, rate);
  } catch (error) {
    logger.warn("Failed to fetch USD→INR rate, falling back to env/static config", {
      fallbackRate: USD_TO_INR_FALLBACK,
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      rate: USD_TO_INR_FALLBACK,
      asOf: STATIC_AS_OF,
      source: "fallback",
    };
  }
}

async function fetchXlmToUsdFromCoinbase(): Promise<FxRate> {
  const res = await fetchWithTimeout(COINBASE_XLM_USD);
  if (!res.ok) {
    throw new Error(`HTTP error! status: ${res.status}`);
  }
  const data = await res.json();
  const rateVal = Number(data.data?.amount);
  if (!isValidRate(rateVal)) {
    throw new Error("Invalid XLM/USD rate returned from Coinbase");
  }
  return { rate: rateVal, asOf: new Date().toISOString(), source: "Coinbase" };
}

async function fetchXlmToUsdFromCoinGecko(): Promise<FxRate> {
  const res = await fetchWithTimeout(COINGECKO_XLM);
  if (!res.ok) {
    throw new Error(`HTTP error! status: ${res.status}`);
  }
  const data = await res.json();
  const rateVal = data.stellar?.usd;
  if (!isValidRate(rateVal)) {
    throw new Error("Invalid XLM/USD rate returned from CoinGecko");
  }
  return { rate: rateVal, asOf: new Date().toISOString(), source: "CoinGecko" };
}

export async function getAssetToUsd(
  assetCode: string,
  cache: FxCache = defaultCache
): Promise<FxRate | null> {
  const normalized = assetCode.toUpperCase();
  const CACHE_KEY = `ASSET_${normalized}_TO_USD`;
  const cached = getCachedRate(cache.get(CACHE_KEY));

  if (cached) {
    return cached;
  }

  let rate: FxRate | null = null;

  if (normalized === "XLM") {
    // CryptoCompare's public endpoint now requires an API key (401), which
    // silently forced every XLM receipt onto the stale fallback rate.
    // Coinbase spot needs no key; CoinGecko is the secondary provider.
    const providers = [
      { name: "Coinbase", fetch: fetchXlmToUsdFromCoinbase },
      { name: "CoinGecko", fetch: fetchXlmToUsdFromCoinGecko },
    ];
    const errors: string[] = [];

    for (const provider of providers) {
      try {
        rate = await provider.fetch();
        break;
      } catch (error) {
        errors.push(
          `${provider.name}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }

    if (!rate) {
      logger.warn("Failed to fetch XLM→USD rate from all providers, using env/static fallback", {
        fallbackRate: XLM_TO_USD_FALLBACK,
        errors,
      });
      rate = {
        rate: XLM_TO_USD_FALLBACK,
        asOf: STATIC_AS_OF,
        source: "fallback",
      };
    }
  } else if (isUsdPeggedAsset(normalized)) {
    rate = {
      rate: 1,
      asOf: STATIC_AS_OF,
      source: "USD-pegged (assumed 1:1)",
    };
  }

  if (!rate) {
    return null;
  }

  return cacheIfLive(cache, CACHE_KEY, rate);
}

/* ------------------------------------------------------------------ */
/*  Historical rates (rate on the transaction date, not lookup time)  */
/* ------------------------------------------------------------------ */

function dateKey(iso: string): string {
  return iso.slice(0, 10);
}

function dayWindow(iso: string): { start: Date; end: Date; date: string } {
  const d = new Date(iso);
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end, date: dateKey(iso) };
}

/**
 * USD→INR on a given date via Frankfurter (ECB reference rates, no key).
 * Falls back to the live rate, clearly marked historical:false.
 */
export async function getUsdToInrAt(
  dateIso: string,
  cache: FxCache = defaultCache
): Promise<FxRate> {
  const CACHE_KEY = `USD_TO_INR_AT_${dateKey(dateIso)}`;
  const cached = getCachedRate(cache.get(CACHE_KEY));
  if (cached) return cached;

  try {
    const res = await fetchWithTimeout(
      `https://api.frankfurter.dev/v1/${dateKey(dateIso)}?base=USD&symbols=INR`
    );
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    const rateVal = data.rates?.INR;
    if (!isValidRate(rateVal)) throw new Error("Invalid historical INR rate");
    const rate: FxRate = {
      rate: rateVal,
      asOf: `${dateKey(dateIso)}T00:00:00Z`,
      source: "Frankfurter (historical)",
      historical: true,
    };
    return cacheIfLive(cache, CACHE_KEY, rate);
  } catch (error) {
    logger.warn("Failed to fetch historical USD→INR, using live rate", {
      date: dateKey(dateIso),
      error: error instanceof Error ? error.message : String(error),
    });
    const live = await getUsdToInr(cache);
    return { ...live, historical: false };
  }
}

async function fetchXlmToUsdHistoricalCoinbase(dateIso: string): Promise<FxRate> {
  const { start, end } = dayWindow(dateIso);
  const padStart = new Date(start.getTime() - 24 * 60 * 60 * 1000);
  const padEnd = new Date(end.getTime() + 24 * 60 * 60 * 1000);
  const url =
    `https://api.exchange.coinbase.com/products/XLM-USD/candles` +
    `?granularity=86400&start=${padStart.toISOString()}&end=${padEnd.toISOString()}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
  const candles = (await res.json()) as unknown;
  if (!Array.isArray(candles)) throw new Error("Invalid candle payload");
  const targetDay = Math.floor(start.getTime() / 1000);
  // Candle: [time, low, high, open, close, volume]
  const match = candles.find(
    (c) => Array.isArray(c) && c[0] === targetDay && isValidRate(c[4])
  ) as [number, number, number, number, number] | undefined;
  if (!match) throw new Error("No daily candle for transaction date");
  return {
    rate: match[4],
    asOf: start.toISOString(),
    source: "Coinbase (historical daily close)",
    historical: true,
  };
}

async function fetchXlmToUsdHistoricalCoinGecko(dateIso: string): Promise<FxRate> {
  const ts = Math.floor(new Date(dateIso).getTime() / 1000);
  const url =
    `https://api.coingecko.com/api/v3/coins/stellar/market_chart/range` +
    `?vs_currency=usd&from=${ts - 43200}&to=${ts + 43200}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
  const data = await res.json();
  const prices = data.prices as Array<[number, number]> | undefined;
  if (!Array.isArray(prices) || prices.length === 0) {
    throw new Error("Invalid CoinGecko range payload");
  }
  const targetMs = ts * 1000;
  const nearest = prices.reduce((best, p) =>
    Math.abs(p[0] - targetMs) < Math.abs(best[0] - targetMs) ? p : best
  );
  if (!isValidRate(nearest[1])) throw new Error("Invalid historical XLM price");
  return {
    rate: nearest[1],
    asOf: new Date(nearest[0]).toISOString(),
    source: "CoinGecko (historical)",
    historical: true,
  };
}

/**
 * Asset→USD on a given date. XLM: Coinbase daily candles, then CoinGecko,
 * then the live rate (historical:false). USD-pegged assets: 1:1.
 * Unknown assets: null (no INR estimate, same as the live path).
 */
export async function getAssetToUsdAt(
  assetCode: string,
  dateIso: string,
  cache: FxCache = defaultCache
): Promise<FxRate | null> {
  const normalized = assetCode.toUpperCase();

  if (isUsdPeggedAsset(normalized)) {
    return { rate: 1, asOf: dateIso, source: "USD-pegged (assumed 1:1)", historical: true };
  }
  if (normalized !== "XLM") return null;

  const CACHE_KEY = `ASSET_XLM_TO_USD_AT_${dateKey(dateIso)}`;
  const cached = getCachedRate(cache.get(CACHE_KEY));
  if (cached) return cached;

  const providers = [
    { name: "Coinbase", fetch: () => fetchXlmToUsdHistoricalCoinbase(dateIso) },
    { name: "CoinGecko", fetch: () => fetchXlmToUsdHistoricalCoinGecko(dateIso) },
  ];
  const errors: string[] = [];
  for (const provider of providers) {
    try {
      const rate = await provider.fetch();
      return cacheIfLive(cache, CACHE_KEY, rate);
    } catch (error) {
      errors.push(
        `${provider.name}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  logger.warn("Failed to fetch historical XLM→USD, using live rate", {
    date: dateKey(dateIso),
    errors,
  });
  const live = await getAssetToUsd("XLM", cache);
  return live ? { ...live, historical: false } : null;
}

/**
 * Last-24h hourly XLM/USD closes for the header sparkline (display only).
 * Returns [] when unavailable — the ticker simply renders without it.
 */
export async function getXlmSparkline24h(): Promise<number[]> {
  // No in-memory cache here: server mode relies on the /api/fx HTTP cache
  // (s-maxage=60) and static mode on the ticker's 60s refresh cadence.
  try {
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    const url =
      `https://api.exchange.coinbase.com/products/XLM-USD/candles` +
      `?granularity=3600&start=${start.toISOString()}&end=${end.toISOString()}`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) return [];
    const candles = (await res.json()) as unknown;
    if (!Array.isArray(candles)) return [];
    // Coinbase returns newest-first: [time, low, high, open, close, volume]
    return candles
      .filter((c) => Array.isArray(c) && isValidRate(c[4]))
      .map((c) => (c as [number, number, number, number, number])[4])
      .reverse();
  } catch {
    return [];
  }
}
