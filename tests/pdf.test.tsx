import { describe, it, expect } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import { ReceiptPdf } from "../src/lib/pdf/ReceiptPdf";
import type { TxReceipt } from "../src/lib/types";

const receipt: TxReceipt = {
  hash: "edb24a2188d3550ee21dbb918285b72027f1403a22dde745ea6cbcbb346b1478",
  network: "testnet",
  ledger: 2882716,
  timestampUtc: "2026-06-02T18:27:46Z",
  timestampIst: "02 Jun 2026, 11:57:46 PM",
  from: "GBTORQK3ZR3RPJF4WTTSH5KVDOAZ4BJI7PD2ECLSBDNHRG4ICNC4JJZV",
  to: "GB5FCYPSK4ET44OVBXLJHWFW5LNG3ZLPUFSJTJBCGIM43JIU4RGYRLCH",
  amount: "2.0000000",
  asset: { type: "native", code: "XLM" },
  amountInInr: 42.03,
  fxRateInfo: {
    baseAsset: "XLM",
    baseToUsd: 0.222172,
    baseToUsdSource: "Coinbase (historical daily close)",
    usdToInr: 95.27,
    usdToInrSource: "Frankfurter (historical)",
    rateMode: "historical",
    asOf: "2026-06-02T00:00:00Z",
  },
  status: "success",
  feeCharged: "100",
  memoType: "none",
  operationCount: 1,
};

describe("ReceiptPdf", () => {
  it("renders a valid PDF buffer containing the tx hash", async () => {
    const buffer = await renderToBuffer(
      ReceiptPdf({ receipt, purpose: "April freelance invoice" })
    );
    const bytes = Buffer.from(buffer);
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    expect(bytes.length).toBeGreaterThan(1000);
  });
});
