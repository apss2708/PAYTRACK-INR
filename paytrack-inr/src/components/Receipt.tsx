import type { TxReceipt } from "@/lib/types";
import { formatAmount, formatInr, truncateAccount } from "@/lib/format";

type ReceiptProps = {
  receipt: TxReceipt;
  purpose: string;
};

const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";

function formatStatus(status: TxReceipt["status"]): string {
  if (status === "success") {
    return "Success";
  }
  if (status === "failed") {
    return "Failed";
  }
  return "Unknown";
}

export default function Receipt({ receipt, purpose }: ReceiptProps) {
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
            Stellar testnet (demo)
          </h3>
        </div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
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
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            To
          </dt>
          <dd className="mt-2 font-mono text-xs text-[var(--ink)] break-all">
            {receipt.to}
          </dd>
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
          <dd className="mt-2 text-[var(--ink)]">Stellar testnet</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Network passphrase
          </dt>
          <dd className="mt-2 text-xs text-[var(--ink)] break-all">
            {NETWORK_PASSPHRASE}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Transaction hash
          </dt>
          <dd className="mt-2 font-mono text-xs text-[var(--ink)] break-all">
            {receipt.hash}
          </dd>
        </div>
      </dl>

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
          INR values are estimates using demo FX rates. Not a bank or on-ramp
          quote.
        </p>
        {receipt.fxRateInfo ? (
          <p className="mt-2 tabular-nums">
            FX snapshot: base {receipt.fxRateInfo.baseAsset}, USD to INR rate {
            receipt.fxRateInfo.usdToInr} as of {receipt.fxRateInfo.asOf}.
          </p>
        ) : null}
      </div>
    </div>
  );
}
