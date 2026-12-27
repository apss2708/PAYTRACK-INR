import { QRCodeSVG } from "qrcode.react";
import AddressLabel from "@/components/AddressLabel";
import CopyButton from "@/components/CopyButton";
import CountUp from "@/components/CountUp";
import Identicon from "@/components/Identicon";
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
  onPurposeChange?: (value: string) => void;
};

function formatStatus(status: TxReceipt["status"]): string {
  if (status === "success") return "Success";
  if (status === "failed") return "Failed";
  return "Unknown";
}

function statusStyles(status: TxReceipt["status"]): string {
  if (status === "success") return "border-emerald-700 bg-emerald-50 text-emerald-800";
  if (status === "failed") return "border-red-700 bg-red-50 text-red-800";
  return "border-amber-600 bg-amber-50 text-amber-800";
}

/** Horizon reports fees in stroops; 1 XLM = 10^7 stroops. */
function formatFeeXlm(feeCharged?: string): string {
  if (!feeCharged) return "";
  const stroops = Number(feeCharged);
  if (!Number.isFinite(stroops)) return "";
  return `${stroops / 10_000_000} XLM`;
}

function FieldLabel({ children }: { children: string }) {
  return (
    <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--muted)]">
      {children}
    </p>
  );
}

export default function Receipt({
  receipt,
  purpose,
  onPurposeChange,
}: ReceiptProps) {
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
    <div className="surface-pass print-reset relative rounded-3xl p-6">
      {/* Header + stamp */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-[var(--muted)]">
            Payment receipt
          </p>
          <h3
            className="mt-1.5 text-2xl font-semibold"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {networkConfig.label}
            {receipt.network === "testnet" ? " (demo)" : ""}
          </h3>
        </div>
        <span
          className={`stamp rounded-md border-2 px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${statusStyles(receipt.status)}`}
        >
          {formatStatus(receipt.status)}
        </span>
      </div>

      <p className="mt-3 text-sm text-[var(--muted)]">{summary}</p>

      {/* Amount hero + timestamp */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--stroke)] bg-gradient-to-br from-[var(--card)] to-[var(--surface)] p-4">
          <FieldLabel>Amount</FieldLabel>
          <p
            className="mt-2 text-[1.7rem] font-semibold leading-tight tabular-nums"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {formatAmount(receipt.amount, receipt.asset.code)}
          </p>
          <p className="mt-1 text-base font-semibold text-[var(--accent)] tabular-nums">
            {typeof receipt.amountInInr === "number" ? (
              <>
                INR{" "}
                <CountUp
                  value={receipt.amountInInr}
                  format={(n) =>
                    new Intl.NumberFormat("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }).format(n)
                  }
                />
              </>
            ) : (
              formatInr(receipt.amountInInr)
            )}
          </p>
          {words ? (
            <p className="mt-1 text-xs text-[var(--muted)]">{words}</p>
          ) : null}
        </div>
        <div className="rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-4">
          <FieldLabel>Timestamp (IST)</FieldLabel>
          <p className="mt-2 text-[1.05rem] font-semibold leading-tight tabular-nums">
            {receipt.timestampIst}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)] tabular-nums">
            {receipt.timestampUtc} UTC
          </p>
        </div>
      </div>

      {/* Transfer row with identicons */}
      <div className="mt-4 grid items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <PartyCard
          label="From"
          account={receipt.from}
          copyLabel="Copy sender account ID"
        />
        <div
          aria-hidden
          className="flex items-center justify-center text-[var(--accent)]"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 rotate-90 sm:rotate-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M4 12h15m0 0-6-6m6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <PartyCard
          label="To"
          account={receipt.to}
          copyLabel="Copy receiver account ID"
        />
      </div>

      {/* Secondary facts */}
      <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt><FieldLabel>Asset</FieldLabel></dt>
          <dd className="mt-1.5 text-[var(--ink)]">{assetLabel}</dd>
        </div>
        {feeLabel ? (
          <div>
            <dt><FieldLabel>Network fee</FieldLabel></dt>
            <dd className="mt-1.5 tabular-nums text-[var(--ink)]">{feeLabel}</dd>
          </div>
        ) : null}
        {receipt.memo ? (
          <div className="sm:col-span-2">
            <dt><FieldLabel>{`On-chain memo (${receipt.memoType})`}</FieldLabel></dt>
            <dd className="mt-1.5 font-mono text-xs break-all text-[var(--ink)]">
              {receipt.memo}
            </dd>
          </div>
        ) : null}
      </dl>

      {/* Purpose — edited on the pass itself */}
      <div className="mt-5 rounded-2xl border border-dashed border-[var(--stroke)] bg-[var(--surface)] px-4 py-3">
        <FieldLabel>Purpose</FieldLabel>
        {onPurposeChange ? (
          <input
            aria-label="Payment purpose"
            value={purpose}
            onChange={(e) => onPurposeChange(e.target.value)}
            placeholder="Add a note — invoice, tuition, support…"
            autoComplete="off"
            className="mt-1.5 w-full bg-transparent text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
          />
        ) : (
          <p className="mt-2 text-sm">
            {purpose.trim() ? purpose : "Not provided"}
          </p>
        )}
      </div>

      {/* Perforation */}
      <div aria-hidden className="relative mt-7 border-t-2 border-dashed border-[var(--stroke)]">
        <span className="pass-notch absolute -top-[13px] -left-[37px] h-6 w-6 rounded-full border" />
        <span className="pass-notch absolute -top-[13px] -right-[37px] h-6 w-6 rounded-full border" />
      </div>

      {/* Stub: verification */}
      <div className="mt-5 flex min-w-0 items-center gap-4">
        <div className="shrink-0 rounded-xl border border-[var(--stroke)] bg-white p-2">
          <QRCodeSVG value={explorerUrl} size={72} marginSize={0} />
        </div>
        <div className="min-w-0 flex-1">
          <FieldLabel>Verify on explorer</FieldLabel>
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
          <p className="mt-2 flex flex-wrap items-center gap-2">
            <span className="truncate font-mono text-[11px] text-[var(--muted)]">
              {truncateAccount(receipt.hash, 18, 8)}
            </span>
            <CopyButton text={receipt.hash} label="Copy transaction hash" />
          </p>
        </div>
      </div>

      {/* Technical details (collapsed on screen, always printed) */}
      <details className="receipt-details group mt-5 rounded-2xl border border-dashed border-[var(--stroke)] bg-[var(--surface-soft)] px-4 py-3">
        <summary className="cursor-pointer text-xs font-semibold text-[var(--muted)] transition hover:text-[var(--accent-strong)]">
          Technical details
        </summary>
        <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt><FieldLabel>Ledger</FieldLabel></dt>
            <dd className="mt-1.5 tabular-nums text-[var(--ink)]">{receipt.ledger}</dd>
          </div>
          <div>
            <dt><FieldLabel>Network</FieldLabel></dt>
            <dd className="mt-1.5 text-[var(--ink)]">{networkConfig.label}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt><FieldLabel>Network passphrase</FieldLabel></dt>
            <dd className="mt-1.5 text-xs break-all text-[var(--ink)]">
              {networkConfig.passphrase}
            </dd>
          </div>
          {receipt.operationCount ? (
            <div>
              <dt><FieldLabel>Operations in tx</FieldLabel></dt>
              <dd className="mt-1.5 tabular-nums text-[var(--ink)]">
                {receipt.operationCount}
              </dd>
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <dt><FieldLabel>Transaction hash</FieldLabel></dt>
            <dd className="mt-1.5 font-mono text-xs break-all text-[var(--ink)]">
              {receipt.hash}
            </dd>
          </div>
        </dl>
      </details>

      {/* FX footnote */}
      <div className="mt-5 text-xs leading-relaxed text-[var(--muted)]">
        <p>
          INR values are estimates using provider FX rates (see snapshot
          below). Not a bank or on-ramp quote.
        </p>
        {receipt.fxRateInfo ? (
          <p className="mt-1.5 tabular-nums">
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

function PartyCard({
  label,
  account,
  copyLabel,
}: {
  label: string;
  account: string;
  copyLabel: string;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-4">
      <div className="flex items-center gap-3">
        <Identicon account={account} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <FieldLabel>{label}</FieldLabel>
            <CopyButton text={account} label={copyLabel} />
          </div>
          <p
            className="mt-1 font-mono text-xs text-[var(--ink)]"
            title={account}
          >
            {truncateAccount(account, 14, 6)}
          </p>
        </div>
      </div>
      <div className="pl-[48px]">
        <AddressLabel account={account} />
      </div>
    </div>
  );
}
