import { describe, it, expect } from "vitest";
import { normalizeReceipt, PaymentRecord } from "../src/app/api/tx/[hash]/route";

describe("normalization", () => {
  it("normalizes a native XLM payment receipt successfully", () => {
    const mockTx = {
      hash: "abc123hash",
      ledger_attr: 456789,
      created_at: "2026-06-02T10:00:00Z",
      successful: true,
    };

    const mockPayment: PaymentRecord = {
      type: "payment",
      from: "GA_SENDER",
      to: "GB_RECEIVER",
      amount: "100.5",
      asset_type: "native",
    };

    const receipt = normalizeReceipt(mockTx, mockPayment, 8361.6, {
      baseAsset: "XLM",
      baseToUsd: 0.1,
      usdToInr: 83.2,
      asOf: "2026-06-01T00:00:00Z",
    });

    expect(receipt.hash).toBe("abc123hash");
    expect(receipt.network).toBe("testnet");
    expect(receipt.ledger).toBe(456789);
    expect(receipt.timestampUtc).toBe("2026-06-02T10:00:00Z");
    expect(receipt.timestampIst).toContain("Jun");
    expect(receipt.timestampIst).toContain("2026");
    expect(receipt.from).toBe("GA_SENDER");
    expect(receipt.to).toBe("GB_RECEIVER");
    expect(receipt.amount).toBe("100.5");
    expect(receipt.asset.code).toBe("XLM");
    expect(receipt.asset.type).toBe("native");
    expect(receipt.amountInInr).toBe(8361.6);
    expect(receipt.status).toBe("success");
  });

  it("normalizes a credit_alphanum4 payment receipt successfully", () => {
    const mockTx = {
      hash: "xyz789hash",
      ledger_attr: 987654,
      created_at: "2026-06-02T18:00:00Z",
      successful: false,
    };

    const mockPayment: PaymentRecord = {
      type: "payment",
      from: "GA_SENDER",
      to: "GB_RECEIVER",
      amount: "50",
      asset_type: "credit_alphanum4",
      asset_code: "USDC",
      asset_issuer: "G_ISSUER",
    };

    const receipt = normalizeReceipt(mockTx, mockPayment, 4160, {
      baseAsset: "USD",
      usdToInr: 83.2,
      asOf: "2026-06-01T00:00:00Z",
    });

    expect(receipt.hash).toBe("xyz789hash");
    expect(receipt.asset.code).toBe("USDC");
    expect(receipt.asset.type).toBe("credit_alphanum4");
    expect(receipt.asset.issuer).toBe("G_ISSUER");
    expect(receipt.status).toBe("failed");
  });

  it("carries network, fee, memo and operation count", () => {
    const receipt = normalizeReceipt(
      {
        hash: "mainnet123",
        ledger_attr: 1,
        created_at: "2026-06-02T10:00:00Z",
        successful: true,
        fee_charged: "100",
        memo: "invoice-42",
        memo_type: "text",
        operation_count: 2,
      },
      {
        type: "payment",
        from: "GA_SENDER",
        to: "GB_RECEIVER",
        amount: "1",
        asset_type: "native",
      },
      undefined,
      undefined,
      "mainnet"
    );
    expect(receipt.network).toBe("mainnet");
    expect(receipt.feeCharged).toBe("100");
    expect(receipt.memo).toBe("invoice-42");
    expect(receipt.memoType).toBe("text");
    expect(receipt.operationCount).toBe(2);
  });
});
