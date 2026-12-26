import { QRCodeSVG } from "qrcode.react";
import AddressLabel from "@/components/AddressLabel";
import type { TxReceipt } from "@/lib/types";
import { NETWORKS } from "@/lib/networks";
import {
  amountInRupeesWords,
  formatAmount,
  formatInr,
  truncateAccount,
} from "@/lib/format";

type ReceiptProps = {
  receipt: TxReceipt;
  purpose: string;
};

function formatStatus(status: TxReceipt["status"]): string {
  if (status === "success") {
    return "Success";
  }
  if (status === "failed") {
    return "Failed";
  }
  return "Unknown";
}

function statusStyles(status: TxReceipt["status"]): string {
  if (status === "success") {
    return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
  if (status === "failed") {
    return "border-red-200 bg-red-50 text-red-800";
  }
  return "border-amber-200 bg-amber-50 text-amber-800";
}

/** Horizon reports fees in stroops; 1 XLM = 10^7 stroops. */
function formatFeeXlm(feeCharged?: string): string {
  if (!feeCharged) return "";
  const stroops = Number(feeCharged);
  if (!Number.isFinite(stroops)) return "";
  return `${stroops / 10_000_000} XLM`;
}

export default function Receipt({ receipt, purpose }: ReceiptProps) {
  const networkConfig = NETWORKS[receipt.network];
  const explorerUrl = networkConfig.explorerTxUrl(receipt.hash);
  const feeLabel = formatFeeXlm(receipt.feeCharged);
  const words = amountInRupeesWords(receipt.amountInInr);
  const issuerShort = receipt.asset.issuer
    ? truncateAccount(receipt.asset.issuer)
    : "";
  const assetLabel =
    receipt.asset.type === "native"
      ? "XLM"
      : issuerShort
      ? `${receipt.asset.code} (${issuerShort})`
      : receipt.asset.code;

  const inrSnippet =
    typeof receipt.amountInInr === "number"
      ? ` (${formatInr(receipt.amountInInr)})`
      : "";
  const summary = `${truncateAccount(receipt.from)} paid ${truncateAccount(
    receipt.to
  )} ${formatAmount(receipt.amount, receipt.asset.code)}${inrSnippet} on ${
    receipt.timestampIst
  }.`;

  return (
    <div className="surface-soft print-reset rounded-3xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
            Payment receipt
          </p>
          <h3
            className="mt-2 text-2xl font-semibold"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {networkConfig.label}
            {receipt.network === "testnet" ? " (demo)" : ""}
          </h3>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusStyles(receipt.status)}`}
        >
          {formatStatus(receipt.status)}
        </span>
      </div>

      <p className="mt-4 text-sm text-[var(--muted)]">{summary}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--stroke)] bg-white p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Amount
          </p>
          <p className="mt-2 text-lg font-semibold tabular-nums">
            {formatAmount(receipt.amount, receipt.asset.code)}
          </p>
          <p className="mt-1 text-sm text-[var(--muted)] tabular-nums">
            {formatInr(receipt.amountInInr)}
          </p>
          {words ? (
            <p className="mt-1 text-xs text-[var(--muted)]">{words}</p>
          ) : null}
        </div>
        <div className="rounded-2xl border border-[var(--stroke)] bg-white p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Timestamp (IST)
          </p>
          <p className="mt-2 text-lg font-semibold tabular-nums">{receipt.timestampIst}</p>
          <p className="mt-1 text-sm text-[var(--muted)] tabular-nums">
            {receipt.timestampUtc} UTC
          </p>
        </div>
      </div>

      <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            From
          </dt>
          <dd className="mt-2 font-mono text-xs text-[var(--ink)] break-all">
            {receipt.from}
          </dd>
          <AddressLabel account={receipt.from} />
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            To
          </dt>
          <dd className="mt-2 font-mono text-xs text-[var(--ink)] break-all">
            {receipt.to}
          </dd>
          <AddressLabel account={receipt.to} />
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Asset
          </dt>
          <dd className="mt-2 text-[var(--ink)]">{assetLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Ledger
          </dt>
          <dd className="mt-2 text-[var(--ink)] tabular-nums">{receipt.ledger}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Network
          </dt>
          <dd className="mt-2 text-[var(--ink)]">{networkConfig.label}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Network passphrase
          </dt>
          <dd className="mt-2 text-xs text-[var(--ink)] break-all">
            {networkConfig.passphrase}
          </dd>
        </div>
        {feeLabel ? (
          <div>
            <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
              Network fee
            </dt>
            <dd className="mt-2 text-[var(--ink)] tabular-nums">{feeLabel}</dd>
          </div>
        ) : null}
        {receipt.operationCount ? (
          <div>
            <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
              Operations in tx
            </dt>
            <dd className="mt-2 text-[var(--ink)] tabular-nums">
              {receipt.operationCount}
            </dd>
          </div>
        ) : null}
        {receipt.memo ? (
          <div>
            <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
              On-chain memo ({receipt.memoType})
            </dt>
            <dd className="mt-2 font-mono text-xs text-[var(--ink)] break-all">
              {receipt.memo}
            </dd>
          </div>
        ) : null}
        <div>
          <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Transaction hash
          </dt>
          <dd className="mt-2 font-mono text-xs text-[var(--ink)] break-all">
            {receipt.hash}
          </dd>
        </div>
      </dl>

      <div className="mt-6 flex items-center gap-4 rounded-2xl border border-[var(--stroke)] bg-white p-4">
        <div className="shrink-0 rounded-xl border border-[var(--stroke)] bg-white p-2">
          <QRCodeSVG value={explorerUrl} size={72} marginSize={0} />
        </div>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Verify on explorer
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Scan to open this transaction on Stellar Expert, or open it
            directly:
          </p>
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 block truncate text-sm font-medium text-[var(--accent)] underline-offset-2 hover:underline"
          >
            {explorerUrl}
          </a>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-dashed border-[var(--stroke)] bg-white px-4 py-3">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
          Purpose
        </p>
        <p className="mt-2 text-sm">
          {purpose.trim() ? purpose : "Not provided"}
        </p>
      </div>

      <div className="mt-6 text-xs text-[var(--muted)]">
        <p>
          INR values are estimates using provider FX rates (see snapshot
          below). Not a bank or on-ramp quote.
        </p>
        {receipt.fxRateInfo ? (
          <p className="mt-2 tabular-nums">
            {receipt.fxRateInfo.rateMode === "historical"
              ? "FX on the transaction date: base "
              : "FX at lookup time: base "}
            {receipt.fxRateInfo.baseAsset}
            {typeof receipt.fxRateInfo.baseToUsd === "number"
              ? ` ${receipt.fxRateInfo.baseToUsd} USD (via ${receipt.fxRateInfo.baseToUsdSource ?? "provider"})`
              : ""}
            , USD to INR {receipt.fxRateInfo.usdToInr} (via{" "}
            {receipt.fxRateInfo.usdToInrSource ?? "provider"}), as of{" "}
            {receipt.fxRateInfo.asOf}.
          </p>
        ) : null}
      </div>
    </div>
  );
}
