import { NextResponse } from "next/server";
import { createStellarClient } from "@/lib/stellarClient";
import {
  getAssetToUsd,
  getAssetToUsdAt,
  getUsdToInr,
  getUsdToInrAt,
  isUsdPeggedAsset,
} from "@/lib/fxClient";
import { logger } from "@/lib/logger";
import { NETWORKS, parseNetwork } from "@/lib/networks";
import { checkRateLimit, rateLimitKeyFromRequest } from "@/lib/rateLimit";

export { checkRateLimit };
import type { AssetInfo, StellarNetwork, TxReceipt } from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

const HASH_REGEX = /^[0-9a-f]{64}$/i;

export const STATUS_OK = 200;
export const STATUS_BAD_REQUEST = 400;
export const STATUS_NOT_FOUND = 404;
export const STATUS_UNPROCESSABLE = 422;
export const STATUS_SERVER_ERROR = 500;

const PAYMENTS_PAGE_LIMIT = 200;
const MAX_PAYMENT_PAGES = 5;
const INR_ROUNDING_MULTIPLIER = 100;

const ERROR_INVALID_HASH = "Invalid transaction hash format.";
const ERROR_NO_PAYMENT =
  "No supported payment operations found in this transaction.";
const ERROR_INVALID_NETWORK = "Invalid network. Use testnet or mainnet.";
const ERROR_RATE_LIMITED = "Too many requests. Please wait a moment and retry.";
const ERROR_UNEXPECTED = "Unexpected error, please try again later.";

const errorNotFound = (network: StellarNetwork) =>
  `Transaction not found on ${NETWORKS[network].label}.`;

/* Rate limiting lives in @/lib/rateLimit (shared with other API routes);
   re-exported above for backwards compatibility with existing tests. */

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

export type PaymentRecord = {
  type: string;
  from: string;
  to: string;
  amount: string;
  asset_type: "native" | "credit_alphanum4" | "credit_alphanum12";
  asset_code?: string;
  asset_issuer?: string;
};

type PaymentsPage = {
  records: PaymentRecord[];
  next?: () => Promise<PaymentsPage>;
};

type HorizonError = {
  response?: {
    status?: number;
  };
  status?: number;
};

/* ------------------------------------------------------------------ */
/*  Dependency Injection interfaces (P3)                              */
/* ------------------------------------------------------------------ */

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface StellarClient {
  transactions(): {
    transaction(hash: string): { call(): Promise<any> };
  };
  payments(): {
    forTransaction(hash: string): {
      limit(n: number): { call(): Promise<any> };
    };
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export interface FxClient {
  getUsdToInr(): Promise<{ rate: number; asOf: string; source: string; historical?: boolean }>;
  getAssetToUsd(
    assetCode: string
  ): Promise<{ rate: number; asOf: string; source: string; historical?: boolean } | null>;
  getUsdToInrAt?(
    dateIso: string
  ): Promise<{ rate: number; asOf: string; source: string; historical?: boolean }>;
  getAssetToUsdAt?(
    assetCode: string,
    dateIso: string
  ): Promise<{ rate: number; asOf: string; source: string; historical?: boolean } | null>;
  isUsdPeggedAsset(assetCode: string): boolean;
}

/* ------------------------------------------------------------------ */
/*  Default client adapters (wrap real implementations)               */
/* ------------------------------------------------------------------ */

function defaultStellarClient(network: StellarNetwork): StellarClient {
  return createStellarClient(network) as unknown as StellarClient;
}

const defaultFxClient: FxClient = {
  getUsdToInr,
  getAssetToUsd,
  getUsdToInrAt,
  getAssetToUsdAt,
  isUsdPeggedAsset,
};

/* ------------------------------------------------------------------ */
/*  Internal helpers                                                  */
/* ------------------------------------------------------------------ */

const buildErrorResponse = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status });

function getErrorStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  const maybeError = error as HorizonError;
  return maybeError.response?.status ?? maybeError.status;
}

export function formatIstTimestamp(timestampUtc: string): string {
  return new Date(timestampUtc).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

export function buildAssetInfo(payment: PaymentRecord): AssetInfo {
  const assetType = payment.asset_type;
  const assetCode =
    assetType === "native"
      ? "XLM"
      : payment.asset_code?.toUpperCase() ?? "UNKNOWN";

  return {
    type: assetType,
    code: assetCode,
    ...(assetType !== "native" && payment.asset_issuer
      ? { issuer: payment.asset_issuer }
      : {}),
  };
}

function getStatus(successful?: boolean): TxReceipt["status"] {
  if (successful === true) {
    return "success";
  }
  if (successful === false) {
    return "failed";
  }
  return "unknown";
}

function roundInr(amount: number): number {
  return Math.round(amount * INR_ROUNDING_MULTIPLIER) / INR_ROUNDING_MULTIPLIER;
}

export function validateHash(hash: string): boolean {
  return HASH_REGEX.test(hash);
}

/* ------------------------------------------------------------------ */
/*  Stellar data fetching (injectable client)                         */
/* ------------------------------------------------------------------ */

type RawPaymentRecord = PaymentRecord & {
  account?: string;
  funder?: string;
  starting_balance?: string;
};

/**
 * Maps a Horizon payments-stream record to the receipt's PaymentRecord.
 * Supported value-moving ops:
 * - `payment`                        — direct payment (amount = received)
 * - `path_payment*`                  — path payment (amount = received amount)
 * - `create_account`                 — account funding (starting_balance)
 * Anything else (offers, Soroban invocations, …) is not a receipt payment.
 */
export function toPaymentRecord(record: RawPaymentRecord): PaymentRecord | null {
  if (record.type === "payment" || record.type.startsWith("path_payment")) {
    return record;
  }
  if (record.type === "create_account" && record.account && record.starting_balance) {
    return {
      type: "create_account",
      from: record.funder ?? "",
      to: record.account,
      amount: record.starting_balance,
      asset_type: "native",
    };
  }
  return null;
}

export async function findPaymentOperation(
  hash: string,
  client: StellarClient = defaultStellarClient("testnet")
): Promise<PaymentRecord | null> {
  let page = (await client
    .payments()
    .forTransaction(hash)
    .limit(PAYMENTS_PAGE_LIMIT)
    .call()) as PaymentsPage;

  let pageCount = 0;
  while (page && page.records && page.records.length > 0 && pageCount < MAX_PAYMENT_PAGES) {
    for (const record of page.records as RawPaymentRecord[]) {
      const payment = toPaymentRecord(record);
      if (payment) {
        return payment;
      }
    }

    if (!page.next || typeof page.next !== "function") {
      break;
    }

    page = await page.next();
    pageCount += 1;
  }

  return null;
}

export async function fetchStellarData(
  hash: string,
  client: StellarClient = defaultStellarClient("testnet")
) {
  const [tx, payment] = await Promise.all([
    client.transactions().transaction(hash).call(),
    findPaymentOperation(hash, client),
  ]);
  return { tx, payment };
}

/* ------------------------------------------------------------------ */
/*  FX conversion (injectable client)                                 */
/* ------------------------------------------------------------------ */

export async function getFxInfo(
  amountValue: number,
  assetCode: string,
  fx: FxClient = defaultFxClient,
  txCreatedAt?: string
): Promise<Pick<TxReceipt, "amountInInr" | "fxRateInfo">> {
  if (!Number.isFinite(amountValue)) {
    return {};
  }

  const normalizedCode = assetCode.toUpperCase();
  // Prefer the rate on the transaction date; the *At providers fall back
  // to live rates internally and report historical:false in that case.
  const useHistorical = Boolean(txCreatedAt && fx.getUsdToInrAt && fx.getAssetToUsdAt);
  const usdToInrPromise =
    useHistorical && txCreatedAt
      ? fx.getUsdToInrAt!(txCreatedAt)
      : fx.getUsdToInr();
  const assetToUsdPromise =
    normalizedCode === "XLM" || !fx.isUsdPeggedAsset(normalizedCode)
      ? useHistorical && txCreatedAt
        ? fx.getAssetToUsdAt!(normalizedCode, txCreatedAt)
        : fx.getAssetToUsd(normalizedCode)
      : Promise.resolve(null);
  const [usdToInr, assetToUsd] = await Promise.all([
    usdToInrPromise,
    assetToUsdPromise,
  ]);

  let amountInInr: number | undefined;
  let fxRateInfo: TxReceipt["fxRateInfo"] | undefined;

  if (normalizedCode === "XLM" && assetToUsd) {
    amountInInr = amountValue * assetToUsd.rate * usdToInr.rate;
    fxRateInfo = {
      baseAsset: "XLM",
      baseToUsd: assetToUsd.rate,
      baseToUsdSource: assetToUsd.source,
      usdToInr: usdToInr.rate,
      usdToInrSource: usdToInr.source,
      rateMode:
        usdToInr.historical && (!assetToUsd || assetToUsd.historical)
          ? "historical"
          : "current",
      asOf: usdToInr.asOf,
    };
  } else if (fx.isUsdPeggedAsset(normalizedCode)) {
    amountInInr = amountValue * usdToInr.rate;
    fxRateInfo = {
      baseAsset: "USD",
      usdToInr: usdToInr.rate,
      usdToInrSource: usdToInr.source,
      rateMode:
        usdToInr.historical && (!assetToUsd || assetToUsd.historical)
          ? "historical"
          : "current",
      asOf: usdToInr.asOf,
    };
  } else if (assetToUsd) {
    amountInInr = amountValue * assetToUsd.rate * usdToInr.rate;
    fxRateInfo = {
      baseAsset: normalizedCode,
      baseToUsd: assetToUsd.rate,
      baseToUsdSource: assetToUsd.source,
      usdToInr: usdToInr.rate,
      usdToInrSource: usdToInr.source,
      rateMode:
        usdToInr.historical && (!assetToUsd || assetToUsd.historical)
          ? "historical"
          : "current",
      asOf: usdToInr.asOf,
    };
  }

  if (typeof amountInInr === "number") {
    amountInInr = roundInr(amountInInr);
  }

  return { amountInInr, fxRateInfo };
}

/* ------------------------------------------------------------------ */
/*  Receipt normalization                                             */
/* ------------------------------------------------------------------ */

type HorizonTx = {
  hash: string;
  ledger_attr: number;
  created_at: string;
  successful?: boolean;
  fee_charged?: string;
  memo?: string;
  memo_type?: string;
  operation_count?: number;
};

export function normalizeReceipt(
  tx: HorizonTx,
  payment: PaymentRecord,
  amountInInr?: number,
  fxRateInfo?: TxReceipt["fxRateInfo"],
  network: StellarNetwork = "testnet"
): TxReceipt {
  return {
    hash: tx.hash,
    network,
    ledger: tx.ledger_attr,
    timestampUtc: tx.created_at,
    timestampIst: formatIstTimestamp(tx.created_at),
    from: payment.from,
    to: payment.to,
    amount: payment.amount,
    asset: buildAssetInfo(payment),
    amountInInr,
    fxRateInfo,
    status: getStatus(tx.successful),
    feeCharged: tx.fee_charged,
    memo: tx.memo_type && tx.memo_type !== "none" ? tx.memo : undefined,
    memoType: tx.memo_type,
    operationCount: tx.operation_count,
  };
}

/* ------------------------------------------------------------------ */
/*  Route handler                                                     */
/* ------------------------------------------------------------------ */

export type TxResult =
  | { status: typeof STATUS_OK; body: { receipt: TxReceipt } }
  | { status: number; body: { error: string } };

/**
 * Core lookup with injectable clients (unit-testable without HTTP).
 * Maps Horizon/FX outcomes to HTTP-shaped results; GET below only adds
 * request validation, rate limiting, and cache headers.
 */
export async function getTxReceipt(
  hash: string,
  network: StellarNetwork,
  stellarClient: StellarClient,
  fx: FxClient = defaultFxClient
): Promise<TxResult> {
  try {
    const { tx, payment } = await fetchStellarData(hash, stellarClient);

    if (!payment) {
      return { status: STATUS_UNPROCESSABLE, body: { error: ERROR_NO_PAYMENT } };
    }

    const asset = buildAssetInfo(payment);
    const amountValue = Number(payment.amount);
    const { amountInInr, fxRateInfo } = await getFxInfo(
      amountValue,
      asset.code,
      fx,
      tx.created_at
    );

    const receipt = normalizeReceipt(tx, payment, amountInInr, fxRateInfo, network);
    return { status: STATUS_OK, body: { receipt } };
  } catch (error) {
    const status = getErrorStatus(error);

    if (status === STATUS_NOT_FOUND) {
      return { status: STATUS_NOT_FOUND, body: { error: errorNotFound(network) } };
    }

    if (status === STATUS_BAD_REQUEST) {
      return { status: STATUS_BAD_REQUEST, body: { error: ERROR_INVALID_HASH } };
    }

    logger.error("Unexpected error in GET /api/tx/:hash", {
      hash,
      network,
      error: error instanceof Error ? error.message : String(error),
    });

    return { status: STATUS_SERVER_ERROR, body: { error: ERROR_UNEXPECTED } };
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ hash: string }> }
) {
  const { hash } = await context.params;
  const trimmed = hash?.trim() ?? "";

  if (!validateHash(trimmed)) {
    return buildErrorResponse(ERROR_INVALID_HASH, STATUS_BAD_REQUEST);
  }

  const networkParam = new URL(request.url).searchParams.get("network");
  if (networkParam !== null && networkParam !== "testnet" && networkParam !== "mainnet") {
    return buildErrorResponse(ERROR_INVALID_NETWORK, STATUS_BAD_REQUEST);
  }
  const network = parseNetwork(networkParam);

  if (!checkRateLimit(rateLimitKeyFromRequest(request))) {
    return buildErrorResponse(ERROR_RATE_LIMITED, 429);
  }

  const { status, body } = await getTxReceipt(
    trimmed,
    network,
    defaultStellarClient(network)
  );

  // A settled transaction is immutable: safe to cache aggressively.
  // Keyed by URL, so testnet/mainnet receipts never collide.
  return NextResponse.json(body, {
    status,
    headers:
      status === STATUS_OK
        ? {
            "Cache-Control":
              "public, s-maxage=86400, stale-while-revalidate=604800",
          }
        : undefined,
  });
}
