import { NETWORKS } from "@/lib/networks";
import type {
  AccountPayment,
  StellarNetwork,
  TxReceipt,
} from "@/lib/types";
import type { StellarClient } from "@/lib/receiptCore";
import type { AccountStellarClient } from "@/lib/accountCore";

/**
 * Browser data layer for the GitHub Pages static export.
 *
 * On Pages there is no server, so the browser talks to Horizon and the
 * FX providers directly (all CORS-enabled) using the same core logic as
 * the API routes. Dynamically imported by callers only in static mode,
 * so the Stellar SDK lands in a separate chunk that server deployments
 * never download.
 */
class ClientDataError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ClientDataError";
    this.status = status;
  }
}

async function horizonServer(network: StellarNetwork) {
  const { Horizon } = await import("@stellar/stellar-sdk");
  return new Horizon.Server(NETWORKS[network].horizonUrl);
}

export async function fetchReceiptClient(
  hash: string,
  network: StellarNetwork
): Promise<TxReceipt> {
  const [{ getTxReceipt }, server] = await Promise.all([
    import("@/lib/receiptCore"),
    horizonServer(network),
  ]);
  const { status, body } = await getTxReceipt(
    hash,
    network,
    server as unknown as StellarClient
  );
  if (status !== 200 || !("receipt" in body)) {
    throw new ClientDataError(
      "error" in body ? body.error : "Unable to fetch transaction. Try again.",
      status
    );
  }
  return body.receipt;
}

export async function fetchAccountClient(
  account: string,
  network: StellarNetwork,
  limit = 20
): Promise<AccountPayment[]> {
  const [{ getAccountPayments }, server] = await Promise.all([
    import("@/lib/accountCore"),
    horizonServer(network),
  ]);
  const { status, body } = await getAccountPayments(
    account,
    network,
    server as unknown as AccountStellarClient,
    limit
  );
  if (status !== 200 || !("payments" in body)) {
    throw new ClientDataError(
      "error" in body ? body.error : "Unable to fetch account history. Try again.",
      status
    );
  }
  return body.payments;
}

export type FxSnapshotClient = {
  xlmUsd: number | null;
  usdToInr: number;
  xlmInr: number | null;
  sparkline?: number[];
};

export async function fetchFxSnapshotClient(): Promise<FxSnapshotClient> {
  const { getAssetToUsd, getUsdToInr, getXlmSparkline24h } =
    await import("@/lib/fxClient");
  const [xlmUsd, usdToInr, sparkline] = await Promise.all([
    getAssetToUsd("XLM"),
    getUsdToInr(),
    getXlmSparkline24h(),
  ]);
  const xlmRate = xlmUsd?.rate ?? null;
  return {
    xlmUsd: xlmRate,
    usdToInr: usdToInr.rate,
    xlmInr: xlmRate !== null ? xlmRate * usdToInr.rate : null,
    sparkline,
  };
}

/** Browser-side PDF (server route remains the primary path). */
export async function generateReceiptPdfBlob(
  receipt: TxReceipt,
  purpose: string
): Promise<Blob> {
  const [{ pdf }, { ReceiptPdf }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/lib/pdf/ReceiptPdf"),
  ]);
  return pdf(ReceiptPdf({ receipt, purpose })).toBlob();
}
