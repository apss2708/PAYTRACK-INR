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

  it("getAssetToUsd handles XLM correctly", async () => {
    const mockPrice = { USD: 0.15 };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockPrice,
    });
    vi.stubGlobal("fetch", fetchMock);

    const { getAssetToUsd } = await import("../src/lib/fxClient");

    const xlm = await getAssetToUsd("XLM");
    expect(xlm).not.toBeNull();
    expect(xlm!.rate).toBe(0.15);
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
});
