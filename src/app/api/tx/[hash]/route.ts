import { NextResponse } from "next/server";
import { createStellarClient } from "@/lib/stellarClient";
import { parseNetwork } from "@/lib/networks";
import { checkRateLimit, rateLimitKeyFromRequest } from "@/lib/rateLimit";
import {
  ERROR_INVALID_HASH,
  STATUS_BAD_REQUEST,
  STATUS_OK,
  getTxReceipt,
  validateHash,
  type StellarClient,
} from "@/lib/receiptCore";

/**
 * Thin HTTP wrapper over lib/receiptCore.ts. The core also runs directly
 * in the browser for the GitHub Pages static export (lib/clientData.ts);
 * this route adds validation, rate limiting, and cache headers.
 */

// Re-exported for existing tests/consumers of the route module.
export {
  STATUS_OK,
  STATUS_BAD_REQUEST,
  STATUS_NOT_FOUND,
  STATUS_UNPROCESSABLE,
  STATUS_SERVER_ERROR,
  formatIstTimestamp,
  buildAssetInfo,
  validateHash,
  toPaymentRecord,
  findPaymentOperation,
  fetchStellarData,
  getFxInfo,
  normalizeReceipt,
  getTxReceipt,
} from "@/lib/receiptCore";
export type {
  PaymentRecord,
  StellarClient,
  FxClient,
  TxResult,
} from "@/lib/receiptCore";

const ERROR_INVALID_NETWORK = "Invalid network. Use testnet or mainnet.";
const ERROR_RATE_LIMITED = "Too many requests. Please wait a moment and retry.";

const buildErrorResponse = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status });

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
    createStellarClient(network) as unknown as StellarClient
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
