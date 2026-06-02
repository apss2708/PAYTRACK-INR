import type { RefObject } from "react";
import type { TxReceipt } from "@/lib/types";
import Receipt from "@/components/Receipt";
import LoadingSkeleton from "@/components/LoadingSkeleton";

type ReceiptContainerProps = {
  receipt: TxReceipt | null;
  purpose: string;
  onPurposeChange: (value: string) => void;
  isLoading: boolean;
  onPrint: () => void;
  printRef: RefObject<HTMLDivElement | null>;
};

export default function ReceiptContainer({
  receipt,
  purpose,
  onPurposeChange,
  isLoading,
  onPrint,
  printRef,
}: ReceiptContainerProps) {
  return (
    <div className="space-y-5">
      <div className="surface-card print-hidden rounded-3xl p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
              Receipt preview
            </p>
            <h2
              className="mt-2 text-2xl font-semibold text-balance"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Ready for sharing
            </h2>
          </div>
          <button
            className="rounded-2xl border border-[var(--stroke)] px-4 py-2 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
            type="button"
            onClick={onPrint}
            disabled={!receipt || isLoading}
          >
            Print or save PDF
          </button>
        </div>

        <label
          htmlFor="purpose"
          className="mt-6 block text-sm font-medium text-[var(--muted)]"
        >
          Payment purpose
        </label>
        <input
          id="purpose"
          name="purpose"
          autoComplete="off"
          className="mt-2 w-full rounded-2xl border border-[var(--stroke)] bg-white px-4 py-3 text-sm text-[var(--ink)] shadow-sm focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[rgba(226,106,59,0.25)] disabled:opacity-60"
          placeholder="e.g. April freelance invoice…"
          value={purpose}
          onChange={(event) => onPurposeChange(event.target.value)}
          disabled={!receipt || isLoading}
        />
        <p className="mt-2 text-xs text-[var(--muted)]">
          This note stays on your device and appears on the receipt.
        </p>
      </div>

      <div ref={printRef}>
        {isLoading ? (
          <LoadingSkeleton />
        ) : receipt ? (
          <Receipt receipt={receipt} purpose={purpose} />
        ) : (
          <div className="surface-soft rounded-3xl p-6 text-sm text-[var(--muted)]">
            Paste a transaction hash to preview the receipt.
          </div>
        )}
      </div>
    </div>
  );
}
