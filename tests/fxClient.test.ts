import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

describe("fxClient", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn());
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("isUsdPeggedAsset identifies USDC/USDT correctly", async () => {
    const { isUsdPeggedAsset } = await import("../src/lib/fxClient");
    expect(isUsdPeggedAsset("USDC")).toBe(true);
    expect(isUsdPeggedAsset("USDT")).toBe(true);
    expect(isUsdPeggedAsset("XLM")).toBe(false);
  });

  it("getUsdToInr fetches rate from API and caches it", async () => {
    const mockRates = { rates: { INR: 85.5 } };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockRates,
    });
    vi.stubGlobal("fetch", fetchMock);

    const { getUsdToInr } = await import("../src/lib/fxClient");

    const first = await getUsdToInr();
    expect(first.rate).toBe(85.5);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Second call should hit the cache and not perform a second network request
    const second = await getUsdToInr();
    expect(second.rate).toBe(85.5);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("getUsdToInr falls back to static rate when API fails", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("Network Error"));
    vi.stubGlobal("fetch", fetchMock);

    const { getUsdToInr } = await import("../src/lib/fxClient");

    const res = await getUsdToInr();
    expect(res.rate).toBe(83.2); // Original static rate fallback
  });

  it("getUsdToInr does not cache fallback rates (retries next call)", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("Network Error"));
    vi.stubGlobal("fetch", fetchMock);

    const { getUsdToInr } = await import("../src/lib/fxClient");

    const first = await getUsdToInr();
    expect(first.source).toBe("fallback");
    const second = await getUsdToInr();
    expect(second.source).toBe("fallback");
    // Fallback must not poison the cache: both calls hit the network.
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("getAssetToUsd handles XLM correctly via Coinbase spot shape", async () => {
    const mockPrice = { data: { amount: "0.15", base: "XLM", currency: "USD" } };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockPrice,
    });
    vi.stubGlobal("fetch", fetchMock);

    const { getAssetToUsd } = await import("../src/lib/fxClient");

    const xlm = await getAssetToUsd("XLM");
    expect(xlm).not.toBeNull();
    expect(xlm!.rate).toBe(0.15);
    expect(xlm!.source).toBe("Coinbase");
  });

  it("getAssetToUsd handles USDC stablecoin", async () => {
    const { getAssetToUsd } = await import("../src/lib/fxClient");

    const usdc = await getAssetToUsd("USDC");
    expect(usdc).not.toBeNull();
    expect(usdc!.rate).toBe(1.0);
  });

  it("getAssetToUsd returns null for unknown asset type", async () => {
    const { getAssetToUsd } = await import("../src/lib/fxClient");

    const unknown = await getAssetToUsd("EUR");
    expect(unknown).toBeNull();
  });

  it("getUsdToInrAt uses Frankfurter historical rate", async () => {
    const fetchMock = vi.fn(async (url: string) => ({
      ok: true,
      json: async () =>
        url.includes("frankfurter")
          ? { rates: { INR: 95.27 }, date: "2026-06-02" }
          : { rates: { INR: 92.9 } },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const { getUsdToInrAt } = await import("../src/lib/fxClient");
    const rate = await getUsdToInrAt("2026-06-02T18:27:46Z");
    expect(rate.rate).toBe(95.27);
    expect(rate.historical).toBe(true);
    expect(rate.source).toContain("Frankfurter");
  });

  it("getAssetToUsdAt uses Coinbase daily candle close for the tx date", async () => {
    // 2026-06-02T00:00:00Z == 1780358400
    const candles = [
      [1780444800, 0.2, 0.23, 0.22, 0.208, 100],
      [1780358400, 0.21, 0.24, 0.24, 0.222172, 100],
      [1780272000, 0.24, 0.27, 0.26, 0.242806, 100],
    ];
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => candles,
    }));
    vi.stubGlobal("fetch", fetchMock);

    const { getAssetToUsdAt } = await import("../src/lib/fxClient");
    const rate = await getAssetToUsdAt("XLM", "2026-06-02T18:27:46Z");
    expect(rate).not.toBeNull();
    expect(rate!.rate).toBe(0.222172);
    expect(rate!.historical).toBe(true);
    expect(rate!.source).toContain("Coinbase");
  });

  it("getXlmSparkline24h returns closes in chronological order", async () => {
    // Coinbase returns newest-first hourly candles [time, low, high, open, close, vol]
    const candles = [
      [1780531200, 0.2, 0.23, 0.22, 0.21, 100],
      [1780527600, 0.2, 0.23, 0.22, 0.18, 100],
      [1780524000, 0.2, 0.23, 0.22, 0.15, 100],
    ];
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => candles }));
    vi.stubGlobal("fetch", fetchMock);

    const { getXlmSparkline24h } = await import("../src/lib/fxClient");
    await expect(getXlmSparkline24h()).resolves.toEqual([0.15, 0.18, 0.21]);
  });

  it("getXlmSparkline24h returns [] on provider failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    const { getXlmSparkline24h } = await import("../src/lib/fxClient");
    await expect(getXlmSparkline24h()).resolves.toEqual([]);
  });
});
