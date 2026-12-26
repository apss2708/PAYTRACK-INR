import { describe, it, expect } from "vitest";
import {
  fetchStellarData,
  findPaymentOperation,
  getFxInfo,
  StellarClient,
  FxClient,
} from "../src/app/api/tx/[hash]/route";

describe("route API helpers with dependency injection", () => {
  it("findPaymentOperation returns the first payment operation it finds", async () => {
    const mockPayments = [
      { type: "create_account", id: "1" },
      {
        type: "payment",
        from: "SENDER",
        to: "RECEIVER",
        amount: "12.34",
        asset_type: "native",
      },
    ];

    const mockStellar: StellarClient = {
      transactions: () => ({
        transaction: () => ({
          call: async () => ({
            hash: "testhash",
            ledger_attr: 123,
            created_at: "2026-06-02T10:00:00Z",
          }),
        }),
      }),
      payments: () => ({
        forTransaction: () => ({
          limit: () => ({
            call: async () => ({
              records: mockPayments,
            }),
          }),
        }),
      }),
    };

    const paymentOp = await findPaymentOperation("testhash", mockStellar);
    expect(paymentOp).not.toBeNull();
    expect(paymentOp?.amount).toBe("12.34");
    expect(paymentOp?.from).toBe("SENDER");
  });

  it("fetchStellarData fetches both transaction and payment concurrently", async () => {
    const mockTx = {
      hash: "mockhash",
      ledger_attr: 500,
      created_at: "2026-06-02T12:00:00Z",
      successful: true,
    };
    const mockPayment = {
      type: "payment",
      from: "FROM",
      to: "TO",
      amount: "10",
      asset_type: "native",
    };

    const mockStellar: StellarClient = {
      transactions: () => ({
        transaction: () => ({
          call: async () => mockTx,
        }),
      }),
      payments: () => ({
        forTransaction: () => ({
          limit: () => ({
            call: async () => ({
              records: [mockPayment],
            }),
          }),
        }),
      }),
    };

    const result = await fetchStellarData("mockhash", mockStellar);
    expect(result.tx).toEqual(mockTx);
    expect(result.payment?.amount).toBe("10");
  });

  it("getFxInfo calculates native asset (XLM) rate correctly", async () => {
    const mockFx: FxClient = {
      getUsdToInr: async () => ({ rate: 80, asOf: "2026-06-01T00:00:00Z", source: "mock" }),
      getAssetToUsd: async () => ({ rate: 0.1, asOf: "2026-06-01T00:00:00Z", source: "mock" }),
      isUsdPeggedAsset: () => false,
    };

    const { amountInInr, fxRateInfo } = await getFxInfo(100, "XLM", mockFx);
    // 100 XLM * 0.1 USD/XLM = 10 USD * 80 INR/USD = 800 INR
    expect(amountInInr).toBe(800);
    expect(fxRateInfo?.baseAsset).toBe("XLM");
    expect(fxRateInfo?.baseToUsd).toBe(0.1);
    expect(fxRateInfo?.usdToInr).toBe(80);
  });

  it("getFxInfo calculates USD-pegged stablecoin rate correctly", async () => {
    const mockFx: FxClient = {
      getUsdToInr: async () => ({ rate: 83.5, asOf: "2026-06-01T00:00:00Z", source: "mock" }),
      getAssetToUsd: async () => null,
      isUsdPeggedAsset: (code) => code === "USDC",
    };

    const { amountInInr, fxRateInfo } = await getFxInfo(50, "USDC", mockFx);
    // 50 USDC * 83.5 INR/USD = 4175 INR
    expect(amountInInr).toBe(4175);
    expect(fxRateInfo?.baseAsset).toBe("USD");
    expect(fxRateInfo?.baseToUsd).toBeUndefined();
    expect(fxRateInfo?.usdToInr).toBe(83.5);
  });
});
