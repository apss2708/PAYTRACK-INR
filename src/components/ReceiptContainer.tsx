import { useState, type RefObject } from "react";
import type { TxReceipt } from "@/lib/types";
import { buildReceiptCsv, downloadTextFile } from "@/lib/csv";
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
  const [copied, setCopied] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const handleDownloadCsv = () => {
    if (!receipt) return;
    downloadTextFile(
      `PayTrack-${receipt.hash.slice(0, 8)}.csv`,
      buildReceiptCsv(receipt, purpose)
    );
  };

  const handleDownloadPdf = async () => {
    if (!receipt || pdfBusy) return;
    setPdfBusy(true);
    setPdfError(null);
    try {
      let blob: Blob;
      if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "1") {
        // GitHub Pages: render in-browser from the receipt already fetched
        // directly from Horizon on this device.
        const { generateReceiptPdfBlob } = await import("@/lib/clientData");
        blob = await generateReceiptPdfBlob(receipt, purpose);
      } else {
        // Server re-fetches the tx from Horizon and renders the PDF from
        // on-chain data — purpose is the only client-supplied text.
        const response = await fetch("/api/receipt/pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            hash: receipt.hash,
            network: receipt.network,
            purpose,
          }),
        });
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error ?? "PDF generation failed. Try again.");
        }
        blob = await response.blob();
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PayTrack-${receipt.hash.slice(0, 8)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setPdfError(
        error instanceof Error ? error.message : "PDF generation failed. Try again."
      );
    } finally {
      setPdfBusy(false);
    }
  };

  const shareUrl = () =>
    typeof window !== "undefined" ? window.location.href : "";

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleShare = async () => {
    const url = shareUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: "PayTrack INR receipt",
          text: receipt
            ? `${receipt.amount} ${receipt.asset.code} on Stellar (${receipt.hash.slice(0, 8)}…)`
            : "PayTrack INR receipt",
          url,
        });
        return;
      } catch {
        // User dismissed the share sheet; fall through to copy.
      }
    }
    void handleCopyLink();
  };

  const actionButtonClass =
    "rounded-2xl border border-[var(--stroke)] px-4 py-2 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer";

  return (
    <div className="space-y-5">
      <div className="surface-card print-hidden rounded-3xl p-6">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
            Receipt preview
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h2
              className="text-2xl font-semibold"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Ready for sharing
            </h2>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              className={actionButtonClass}
              type="button"
              onClick={handleCopyLink}
              disabled={!receipt || isLoading}
            >
              {copied ? "Link copied!" : "Copy link"}
            </button>
            <button
              className={actionButtonClass}
              type="button"
              onClick={handleShare}
              disabled={!receipt || isLoading}
            >
              Share
            </button>
            <button
              className={actionButtonClass}
              type="button"
              onClick={handleDownloadPdf}
              disabled={!receipt || isLoading || pdfBusy}
            >
              {pdfBusy ? "Generating PDF…" : "Download PDF"}
            </button>
            <button
              className={actionButtonClass}
              type="button"
              onClick={handleDownloadCsv}
              disabled={!receipt || isLoading}
            >
              CSV for your CA
            </button>
            <button
              className={actionButtonClass}
              type="button"
              onClick={onPrint}
              disabled={!receipt || isLoading}
            >
              Print
            </button>
          </div>
        </div>
        {pdfError ? (
          <p role="alert" className="mt-3 text-sm font-medium text-red-700">
            {pdfError}
          </p>
        ) : null}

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

      <div ref={printRef} aria-live="polite">
        {isLoading ? (
          <LoadingSkeleton />
        ) : receipt ? (
          <div key={receipt.hash} className="receipt-enter">
            <Receipt receipt={receipt} purpose={purpose} />
          </div>
        ) : (
          <div className="surface-soft rounded-3xl p-6 text-sm text-[var(--muted)]">
            Paste a transaction hash to preview the receipt.
          </div>
        )}
      </div>
    </div>
  );
}
