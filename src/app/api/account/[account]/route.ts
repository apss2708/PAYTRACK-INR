import { NextResponse } from "next/server";
import { createStellarClient } from "@/lib/stellarClient";
import { logger } from "@/lib/logger";
import { NETWORKS, parseNetwork } from "@/lib/networks";
import { checkRateLimit, rateLimitKeyFromRequest } from "@/lib/rateLimit";
import {
  buildAssetInfo,
  toPaymentRecord,
  type PaymentRecord,
} from "@/app/api/tx/[hash]/route";
import type {
  AccountPayment,
  StellarNetwork,
} from "@/lib/types";

export { ACCOUNT_REGEX } from "@/lib/validation";
import { ACCOUNT_REGEX } from "@/lib/validation";

const ERROR_INVALID_ACCOUNT = "Invalid Stellar account ID (must start with G, 56 characters).";
const ERROR_RATE_LIMITED = "Too many requests. Please wait a moment and retry.";
const ERROR_UNEXPECTED = "Unexpected error, please try again later.";

const clampLimit = (raw: string | null): number => {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 20;
  return Math.min(50, Math.max(1, Math.floor(n)));
};

/* ------------------------------------------------------------------ */
/*  Dependency injection (mirrors the tx route)                       */
/* ------------------------------------------------------------------ */

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface AccountStellarClient {
  payments(): {
    forAccount(account: string): {
      limit(n: number): { call(): Promise<any> };
    };
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

type RawAccountPayment = PaymentRecord & {
  transaction_hash?: string;
  created_at?: string;
  account?: string;
  funder?: string;
  starting_balance?: string;
};

export type AccountResult =
  | {
      status: 200;
      body: { account: string; network: StellarNetwork; payments: AccountPayment[] };
    }
  | { status: number; body: { error: string } };

function horizonStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const e = error as { response?: { status?: number }; status?: number };
  return e.response?.status ?? e.status;
}

/** Core account-history lookup with an injectable client. */
export async function getAccountPayments(
  account: string,
  network: StellarNetwork,
  client: AccountStellarClient,
  limit = 20
): Promise<AccountResult> {
  try {
    const page = await client.payments().forAccount(account).limit(limit).call();
    const records = (page?.records ?? []) as RawAccountPayment[];
    const payments: AccountPayment[] = [];

    for (const record of records) {
      const payment = toPaymentRecord(record);
      if (!payment || !record.transaction_hash) continue;
      payments.push({
        hash: record.transaction_hash,
        type: payment.type,
        timestampUtc: record.created_at ?? "",
        from: payment.from,
        to: payment.to,
        amount: payment.amount,
        asset: buildAssetInfo(payment),
      });
    }

    return { status: 200, body: { account, network, payments } };
  } catch (error) {
    if (horizonStatus(error) === 404) {
      return {
        status: 404,
        body: { error: `Account not found on ${NETWORKS[network].label}.` },
      };
    }
    logger.error("Unexpected error in GET /api/account/:account", {
      account,
      network,
      error: error instanceof Error ? error.message : String(error),
    });
    return { status: 500, body: { error: ERROR_UNEXPECTED } };
  }
}

/* ------------------------------------------------------------------ */
/*  Route handler                                                     */
/* ------------------------------------------------------------------ */

export async function GET(
  request: Request,
  context: { params: Promise<{ account: string }> }
) {
  const { account } = await context.params;
  const trimmed = account?.trim() ?? "";

  if (!ACCOUNT_REGEX.test(trimmed)) {
    return NextResponse.json(
      { error: ERROR_INVALID_ACCOUNT },
      { status: 400 }
    );
  }

  const params = new URL(request.url).searchParams;
  const networkParam = params.get("network");
  if (networkParam !== null && networkParam !== "testnet" && networkParam !== "mainnet") {
    return NextResponse.json(
      { error: "Invalid network. Use testnet or mainnet." },
      { status: 400 }
    );
  }
  const network = parseNetwork(networkParam);

  if (!checkRateLimit(rateLimitKeyFromRequest(request))) {
    return NextResponse.json({ error: ERROR_RATE_LIMITED }, { status: 429 });
  }

  const { status, body } = await getAccountPayments(
    trimmed,
    network,
    createStellarClient(network) as unknown as AccountStellarClient,
    clampLimit(params.get("limit"))
  );

  return NextResponse.json(body, {
    status,
    headers:
      status === 200
        ? { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" }
        : undefined,
  });
}
