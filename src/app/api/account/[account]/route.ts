import { NextResponse } from "next/server";
import { createStellarClient } from "@/lib/stellarClient";
import { parseNetwork } from "@/lib/networks";
import { checkRateLimit, rateLimitKeyFromRequest } from "@/lib/rateLimit";
import { ACCOUNT_REGEX } from "@/lib/validation";
import {
  getAccountPayments,
  type AccountStellarClient,
} from "@/lib/accountCore";

/**
 * Thin HTTP wrapper over lib/accountCore.ts (see tx route for rationale).
 */

// Re-exported for existing tests/consumers of the route module.
export { getAccountPayments } from "@/lib/accountCore";
export { ACCOUNT_REGEX } from "@/lib/validation";
export type { AccountStellarClient, AccountResult } from "@/lib/accountCore";

const ERROR_INVALID_ACCOUNT =
  "Invalid Stellar account ID (must start with G, 56 characters).";
const ERROR_INVALID_NETWORK = "Invalid network. Use testnet or mainnet.";
const ERROR_RATE_LIMITED = "Too many requests. Please wait a moment and retry.";

const clampLimit = (raw: string | null): number => {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 20;
  return Math.min(50, Math.max(1, Math.floor(n)));
};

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
      { error: ERROR_INVALID_NETWORK },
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
