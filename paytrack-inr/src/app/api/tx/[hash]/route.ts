import { NextResponse } from "next/server";
import { stellarServer } from "@/lib/stellarClient";
import { getAssetToUsd, getUsdToInr, isUsdPeggedAsset } from "@/lib/fxClient";
import { logger } from "@/lib/logger";
import type { AssetInfo, TxReceipt } from "@/lib/types";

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
const ERROR_NOT_FOUND = "Transaction not found on Stellar testnet.";
const ERROR_UNEXPECTED = "Unexpected error, please try again later.";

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
  getUsdToInr(): Promise<{ rate: number; asOf: string }>;
  getAssetToUsd(assetCode: string): Promise<{ rate: number; asOf: string } | null>;
  isUsdPeggedAsset(assetCode: string): boolean;
}

/* ------------------------------------------------------------------ */
/*  Default client adapters (wrap real implementations)               */
/* ------------------------------------------------------------------ */

const defaultStellarClient: StellarClient = stellarServer as StellarClient;

const defaultFxClient: FxClient = {
  getUsdToInr,
  getAssetToUsd,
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

export async function findPaymentOperation(
  hash: string,
  client: StellarClient = defaultStellarClient
): Promise<PaymentRecord | null> {
  let page = (await client
    .payments()
    .forTransaction(hash)
    .limit(PAYMENTS_PAGE_LIMIT)
    .call()) as PaymentsPage;

  let pageCount = 0;
  while (page && page.records && page.records.length > 0 && pageCount < MAX_PAYMENT_PAGES) {
    const payment = page.records.find((record) => record.type === "payment");
    if (payment) {
      return payment;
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
  client: StellarClient = defaultStellarClient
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
  fx: FxClient = defaultFxClient
): Promise<Pick<TxReceipt, "amountInInr" | "fxRateInfo">> {
  if (!Number.isFinite(amountValue)) {
    return {};
  }

  const normalizedCode = assetCode.toUpperCase();
  const usdToInrPromise = fx.getUsdToInr();
  const assetToUsdPromise =
    normalizedCode === "XLM" || !fx.isUsdPeggedAsset(normalizedCode)
      ? fx.getAssetToUsd(normalizedCode)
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
      usdToInr: usdToInr.rate,
      asOf: usdToInr.asOf,
    };
  } else if (fx.isUsdPeggedAsset(normalizedCode)) {
    amountInInr = amountValue * usdToInr.rate;
    fxRateInfo = {
      baseAsset: "USD",
      usdToInr: usdToInr.rate,
      asOf: usdToInr.asOf,
    };
  } else if (assetToUsd) {
    amountInInr = amountValue * assetToUsd.rate * usdToInr.rate;
    fxRateInfo = {
      baseAsset: normalizedCode,
      baseToUsd: assetToUsd.rate,
      usdToInr: usdToInr.rate,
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

export function normalizeReceipt(
  tx: { hash: string; ledger_attr: number; created_at: string; successful?: boolean },
  payment: PaymentRecord,
  amountInInr?: number,
  fxRateInfo?: TxReceipt["fxRateInfo"]
): TxReceipt {
  return {
    hash: tx.hash,
    network: "testnet",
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
  };
}

/* ------------------------------------------------------------------ */
/*  Route handler                                                     */
/* ------------------------------------------------------------------ */

export async function GET(
  _: Request,
  context: { params: Promise<{ hash: string }> }
) {
  const { hash } = await context.params;
  const trimmed = hash?.trim() ?? "";

  if (!validateHash(trimmed)) {
    return buildErrorResponse(ERROR_INVALID_HASH, STATUS_BAD_REQUEST);
  }

  try {
    const { tx, payment } = await fetchStellarData(trimmed);

    if (!payment) {
      return buildErrorResponse(ERROR_NO_PAYMENT, STATUS_UNPROCESSABLE);
    }

    const asset = buildAssetInfo(payment);
    const amountValue = Number(payment.amount);
    const { amountInInr, fxRateInfo } = await getFxInfo(
      amountValue,
      asset.code
    );

    const receipt = normalizeReceipt(tx, payment, amountInInr, fxRateInfo);

    return NextResponse.json({ receipt }, { status: STATUS_OK });
  } catch (error) {
    const status = getErrorStatus(error);

    if (status === STATUS_NOT_FOUND) {
      return buildErrorResponse(ERROR_NOT_FOUND, STATUS_NOT_FOUND);
    }

    if (status === STATUS_BAD_REQUEST) {
      return buildErrorResponse(ERROR_INVALID_HASH, STATUS_BAD_REQUEST);
    }

    logger.error("Unexpected error in GET /api/tx/:hash", {
      hash: trimmed,
      error: error instanceof Error ? error.message : String(error),
    });

    return buildErrorResponse(ERROR_UNEXPECTED, STATUS_SERVER_ERROR);
  }
}
