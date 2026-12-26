import type { AccountPayment, TxReceipt } from "./types";

function escapeCell(value: unknown): string {
  const text = value === undefined || value === null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCell).join(","));
  return lines.join("\r\n") + "\r\n";
}

/**
 * One-receipt CSV shaped for handover to a CA / Schedule VDA workings:
 * what was received, when (UTC+IST), its INR value and the FX snapshot
 * behind it, plus the on-chain hash for verification.
 */
export function buildReceiptCsv(receipt: TxReceipt, purpose: string): string {
  const feeXlm = receipt.feeCharged
    ? Number(receipt.feeCharged) / 10_000_000
    : "";

  return toCsv(
    [
      "hash", "network", "ledger", "timestamp_utc", "timestamp_ist",
      "from", "to", "amount", "asset_code", "asset_issuer",
      "amount_inr_estimate", "fx_rate_mode", "base_to_usd", "base_to_usd_source",
      "usd_to_inr", "usd_to_inr_source", "fx_as_of", "status",
      "fee_xlm", "memo_type", "memo", "purpose",
    ],
    [
      [
        receipt.hash, receipt.network, receipt.ledger, receipt.timestampUtc,
        receipt.timestampIst, receipt.from, receipt.to, receipt.amount,
        receipt.asset.code, receipt.asset.issuer ?? "",
        receipt.amountInInr ?? "", receipt.fxRateInfo?.rateMode ?? "",
        receipt.fxRateInfo?.baseToUsd ?? "", receipt.fxRateInfo?.baseToUsdSource ?? "",
        receipt.fxRateInfo?.usdToInr ?? "", receipt.fxRateInfo?.usdToInrSource ?? "",
        receipt.fxRateInfo?.asOf ?? "", receipt.status,
        feeXlm, receipt.memoType ?? "", receipt.memo ?? "", purpose.trim(),
      ],
    ]
  );
}

/** Account-history CSV (INR column intentionally absent: per-payment FX
 *  conversion happens on the receipt view, at transaction-date rates). */
export function buildAccountPaymentsCsv(
  account: string,
  network: string,
  payments: AccountPayment[]
): string {
  return toCsv(
    [
      "account", "network", "transaction_hash", "timestamp_utc",
      "type", "from", "to", "amount", "asset_code", "asset_issuer",
    ],
    payments.map((p) => [
      account, network, p.hash, p.timestampUtc, p.type, p.from, p.to,
      p.amount, p.asset.code, p.asset.issuer ?? "",
    ])
  );
}

/** Browser helper: trigger a download for generated text content. */
export function downloadTextFile(filename: string, text: string, mime = "text/csv;charset=utf-8"): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
