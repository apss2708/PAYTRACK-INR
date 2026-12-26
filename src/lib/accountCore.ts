import { logger } from "@/lib/logger";
import { NETWORKS } from "@/lib/networks";
import {
  buildAssetInfo,
  toPaymentRecord,
  type PaymentRecord,
} from "@/lib/receiptCore";
import type { AccountPayment, StellarNetwork } from "@/lib/types";

/**
 * Client-safe account-history core (see receiptCore.ts for rationale):
 * runs identically in the API route and in the browser static export.
 */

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
    logger.error("Unexpected error fetching account payments", {
      account,
      network,
      error: error instanceof Error ? error.message : String(error),
    });
    return { status: 500, body: { error: "Unexpected error, please try again later." } };
  }
}
