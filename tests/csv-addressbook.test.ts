import { describe, it, expect } from "vitest";
import { buildReceiptCsv, buildAccountPaymentsCsv } from "../src/lib/csv";
import {
  loadAddressBook,
  parseAddressBook,
  saveLabel,
  labelFor,
  type KeyValueStorage,
} from "../src/lib/addressBook";
import type { TxReceipt } from "../src/lib/types";

const receipt: TxReceipt = {
  hash: "abc123",
  network: "testnet",
  ledger: 7,
  timestampUtc: "2026-06-02T10:00:00Z",
  timestampIst: "02 Jun 2026, 03:30:00 PM",
  from: "GA_SENDER",
  to: "GB_RECEIVER",
  amount: "100",
  asset: { type: "native", code: "XLM" },
  amountInInr: 2090,
  fxRateInfo: {
    baseAsset: "XLM",
    baseToUsd: 0.22,
    baseToUsdSource: "Coinbase (historical daily close)",
    usdToInr: 95,
    usdToInrSource: "Frankfurter (historical)",
    rateMode: "historical",
    asOf: "2026-06-02T00:00:00Z",
  },
  status: "success",
  feeCharged: "100",
  memoType: "text",
  memo: "inv,1",
  operationCount: 1,
};

describe("CSV export", () => {
  it("receipt CSV carries FX snapshot and escapes commas/quotes", () => {
    const csv = buildReceiptCsv(receipt, 'Freelance, "phase 2"');
    const [header, row] = csv.trim().split("\r\n");
    expect(header).toContain("amount_inr_estimate");
    expect(header).toContain("fx_rate_mode");
    expect(row).toContain("2090");
    expect(row).toContain("historical");
    expect(row).toContain('"inv,1"');
    expect(row).toContain('"Freelance, ""phase 2"""');
    expect(row).toContain("abc123");
  });

  it("account CSV lists rows with hashes", () => {
    const csv = buildAccountPaymentsCsv("GACC", "mainnet", [
      {
        hash: "h1",
        type: "payment",
        timestampUtc: "2026-06-02T10:00:00Z",
        from: "GA_A",
        to: "GB_B",
        amount: "5",
        asset: { type: "native", code: "XLM" },
      },
    ]);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain("h1");
    expect(lines[1]).toContain("mainnet");
  });
});

function fakeStorage(): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
  };
}

describe("address book", () => {
  it("round-trips labels and deletes on empty label", () => {
    const storage = fakeStorage();
    let book = saveLabel(storage, {}, "GAAA", "Client X");
    expect(labelFor(book, "GAAA")).toBe("Client X");
    book = saveLabel(storage, book, "GAAA", "   ");
    expect(labelFor(book, "GAAA")).toBe("");
    expect(loadAddressBook(storage)).toEqual({});
  });

  it("tolerates corrupt storage", () => {
    expect(parseAddressBook("not-json")).toEqual({});
    expect(parseAddressBook('["x"]')).toEqual({});
    expect(parseAddressBook('{"GAAA": 3, "GBBB": "Tuition"}')).toEqual({
      GBBB: "Tuition",
    });
    expect(loadAddressBook(null)).toEqual({});
  });
});
