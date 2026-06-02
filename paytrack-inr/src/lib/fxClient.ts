import { logger } from "./logger";

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

export type FxRate = {
  rate: number;
  asOf: string;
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

/* ------------------------------------------------------------------ */
/*  Default cache instance (swappable via createFxClient)             */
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

/* ------------------------------------------------------------------ */
/*  Network helper                                                    */
/* ------------------------------------------------------------------ */

async function fetchWithTimeout(url: string, timeoutMs = 2000): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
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
    const res = await fetchWithTimeout("https://open.er-api.com/v6/latest/USD");
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    const data = await res.json();
    const rateVal = data.rates?.INR;
    if (typeof rateVal !== "number" || Number.isNaN(rateVal)) {
      throw new Error("Invalid INR rate returned from API");
    }
    const rate: FxRate = {
      rate: rateVal,
      asOf: new Date().toISOString(),
    };
    cache.set(CACHE_KEY, makeCacheEntry(rate));
    return rate;
  } catch (error) {
    logger.warn("Failed to fetch USD→INR rate, falling back to env/static config", {
      fallbackRate: USD_TO_INR_FALLBACK,
      error: error instanceof Error ? error.message : String(error),
    });
    const rate: FxRate = {
      rate: USD_TO_INR_FALLBACK,
      asOf: STATIC_AS_OF,
    };
    cache.set(CACHE_KEY, makeCacheEntry(rate));
    return rate;
  }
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
    try {
      const res = await fetchWithTimeout("https://min-api.cryptocompare.com/data/price?fsym=XLM&tsyms=USD");
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const data = await res.json();
      const rateVal = data.USD;
      if (typeof rateVal !== "number" || Number.isNaN(rateVal)) {
        throw new Error("Invalid USD rate returned from API");
      }
      rate = {
        rate: rateVal,
        asOf: new Date().toISOString(),
      };
    } catch (error) {
      logger.warn("Failed to fetch XLM→USD rate, falling back to env/static config", {
        fallbackRate: XLM_TO_USD_FALLBACK,
        error: error instanceof Error ? error.message : String(error),
      });
      rate = {
        rate: XLM_TO_USD_FALLBACK,
        asOf: STATIC_AS_OF,
      };
    }
  } else if (isUsdPeggedAsset(normalized)) {
    rate = {
      rate: 1,
      asOf: STATIC_AS_OF,
    };
  }

  if (!rate) {
    return null;
  }

  cache.set(CACHE_KEY, makeCacheEntry(rate));
  return rate;
}
