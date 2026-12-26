import { describe, it, expect } from "vitest";
import {
  GET,
  getTxReceipt,
  type FxClient,
  type StellarClient,
} from "../src/app/api/tx/[hash]/route";
import { getAccountPayments } from "../src/app/api/account/[account]/route";

const HASH = "a".repeat(64);

const historicalFx: FxClient = {
  getUsdToInr: async () => ({ rate: 90, asOf: "2026-12-26T00:00:00Z", source: "live" }),
  getAssetToUsd: async () => ({ rate: 0.2, asOf: "2026-12-26T00:00:00Z", source: "live" }),
  getUsdToInrAt: async () => ({
    rate: 95,
    asOf: "2026-06-02T00:00:00Z",
    source: "Frankfurter (historical)",
    historical: true,
  }),
  getAssetToUsdAt: async () => ({
    rate: 0.22,
    asOf: "2026-06-02T00:00:00Z",
    source: "Coinbase (historical daily close)",
    historical: true,
  }),
  isUsdPeggedAsset: () => false,
};

function stellarWith(txResult: unknown, paymentRecords: unknown[]): StellarClient {
  return {
    transactions: () => ({
      transaction: () => ({
        call: async () => {
          if (txResult instanceof Error) throw txResult;
          return txResult;
        },
      }),
    }),
    payments: () => ({
      forTransaction: () => ({
        limit: () => ({
          call: async () => ({ records: paymentRecords }),
        }),
      }),
    }),
  } as unknown as StellarClient;
}

const okTx = {
  hash: HASH,
  ledger_attr: 42,
  created_at: "2026-06-02T10:00:00Z",
  successful: true,
  fee_charged: "100",
  operation_count: 1,
};

const okPayment = {
  type: "payment",
  from: "GA_SENDER",
  to: "GB_RECEIVER",
  amount: "100",
  asset_type: "native",
};

describe("getTxReceipt (route core)", () => {
  it("200: uses historical FX at the transaction date", async () => {
    const result = await getTxReceipt(
      HASH,
      "mainnet",
      stellarWith(okTx, [okPayment]),
      historicalFx
    );
    expect(result.status).toBe(200);
    if (result.status !== 200) throw new Error("expected 200");
    // 100 XLM * 0.22 (hist) * 95 (hist) = 2090
    expect(result.body.receipt.amountInInr).toBe(2090);
    expect(result.body.receipt.fxRateInfo?.rateMode).toBe("historical");
    expect(result.body.receipt.network).toBe("mainnet");
  });

  it("422: no supported payment operation", async () => {
    const result = await getTxReceipt(
      HASH,
      "testnet",
      stellarWith(okTx, [{ type: "invoke_host_function" }]),
      historicalFx
    );
    expect(result.status).toBe(422);
  });

  it("404: Horizon not-found maps to network-aware message", async () => {
    const notFound = Object.assign(new Error("Not Found"), {
      response: { status: 404 },
    });
    const result = await getTxReceipt(
      HASH,
      "mainnet",
      stellarWith(notFound, []),
      historicalFx
    );
    expect(result.status).toBe(404);
    if (result.status === 200) throw new Error("unreachable");
    expect(result.body.error).toContain("mainnet");
  });

  it("500: unexpected errors are logged-shaped generic failures", async () => {
    const result = await getTxReceipt(
      HASH,
      "testnet",
      stellarWith(new Error("boom"), []),
      historicalFx
    );
    expect(result.status).toBe(500);
  });
});

describe("GET handler validation (no upstream calls)", () => {
  const ctx = (hash: string) => ({ params: Promise.resolve({ hash }) });

  it("400 on malformed hash", async () => {
    const res = await GET(new Request("http://x/api/tx/nope"), ctx("nope"));
    expect(res.status).toBe(400);
  });

  it("400 on invalid network param", async () => {
    const res = await GET(
      new Request(`http://x/api/tx/${HASH}?network=devnet`),
      ctx(HASH)
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toContain("Invalid network");
  });
});

describe("getAccountPayments (account route core)", () => {
  const accountClient = (records: unknown) =>
    ({
      payments: () => ({
        forAccount: () => ({
          limit: () => ({ call: async () => ({ records }) }),
        }),
      }),
    }) as never;

  it("maps payments, skips Soroban ops, keeps newest-first order", async () => {
    const result = await getAccountPayments(
      "GAVY" + "A".repeat(52),
      "testnet",
      accountClient([
        {
          type: "payment",
          transaction_hash: "h1",
          created_at: "2026-06-02T10:00:00Z",
          from: "GA_A",
          to: "GB_B",
          amount: "5",
          asset_type: "native",
        },
        {
          type: "invoke_host_function",
          transaction_hash: "h2",
          created_at: "2026-06-02T09:00:00Z",
        },
        {
          type: "create_account",
          transaction_hash: "h3",
          created_at: "2026-06-02T08:00:00Z",
          account: "GB_B",
          funder: "GA_A",
          starting_balance: "2",
          asset_type: "native",
        },
      ]),
      20
    );
    expect(result.status).toBe(200);
    if (result.status !== 200) throw new Error("expected 200");
    expect(result.body.payments.map((p) => p.hash)).toEqual(["h1", "h3"]);
    expect(result.body.payments[1].amount).toBe("2");
  });

  it("404 for unknown accounts", async () => {
    const notFound = Object.assign(new Error("Not Found"), {
      response: { status: 404 },
    });
    const result = await getAccountPayments(
      "GAVY" + "A".repeat(52),
      "mainnet",
      {
        payments: () => ({
          forAccount: () => ({
            limit: () => ({
              call: async () => {
                throw notFound;
              },
            }),
          }),
        }),
      } as never,
      20
    );
    expect(result.status).toBe(404);
  });
});
