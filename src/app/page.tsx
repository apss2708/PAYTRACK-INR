"use client";

import { Suspense } from "react";
import TransactionInput, {
  type SampleTransaction,
} from "@/components/TransactionInput";
import AccountLookup from "@/components/AccountLookup";
import RecentLookups from "@/components/RecentLookups";
import FxTicker from "@/components/FxTicker";
import ErrorBanner from "@/components/ErrorBanner";
import ReceiptContainer from "@/components/ReceiptContainer";
import { useTransactionReceipt } from "@/hooks/useTransactionReceipt";
import type { StellarNetwork } from "@/lib/types";

const SAMPLE_TRANSACTIONS: SampleTransaction[] = [
  {
    label: "XLM payment",
    hash: "edb24a2188d3550ee21dbb918285b72027f1403a22dde745ea6cbcbb346b1478",
  },
  {
    label: "XLM payment 2",
    hash: "1e185fadc819948372d9ba583de78e2548fc5344c0e817631d100314a3f9de82",
  },
  {
    label: "Contract tx",
    hash: "119fe40ec7aaac51280a3984eb5ddfde375d5f7584512cf525aaf2d5b935d464",
  },
];

const NETWORK_OPTIONS: { id: StellarNetwork; label: string }[] = [
  { id: "testnet", label: "Testnet" },
  { id: "mainnet", label: "Mainnet" },
];

function HomeContent() {
  const {
    hash,
    setHash,
    network,
    setNetwork,
    receipt,
    purpose,
    setPurpose,
    inputError,
    clearInputError,
    error,
    errorDetails,
    isLoading,
    recents,
    clearRecents,
    printRef,
    handleSubmit,
    handleSampleClick,
    handlePrint,
  } = useTransactionReceipt();

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 right-[-120px] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle_at_center,rgba(226,106,59,0.30),rgba(226,106,59,0))] blur-3xl print-hidden"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 left-[-80px] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle_at_center,rgba(44,106,79,0.22),rgba(44,106,79,0))] blur-3xl print-hidden"
      />

      {/* Top bar: brand, live rates, network switch */}
      <header className="print-hidden sticky top-0 z-20 border-b border-[var(--stroke)]/70 bg-[rgba(247,241,234,0.85)] backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <div className="flex items-center gap-3">
            <div
              aria-hidden
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent)] text-lg font-bold text-white shadow-sm"
            >
              ₹
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight">
                PayTrack INR
              </p>
              <p className="text-xs leading-tight text-[var(--muted)]">
                Stellar receipt builder
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FxTicker />
            <div
              role="group"
              aria-label="Stellar network"
              className="inline-flex gap-1 rounded-full border border-[var(--stroke)] bg-white/70 p-1"
            >
              {NETWORK_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={network === option.id}
                  onClick={() => setNetwork(option.id)}
                  disabled={isLoading}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 ${
                    network === option.id
                      ? "bg-[var(--accent)] text-white shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Compact hero */}
      <div className="print-hidden relative z-10 mx-auto w-full max-w-6xl px-6 pt-8">
        <div className="max-w-2xl">
          <h1
            className="text-3xl font-semibold leading-tight text-balance sm:text-4xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Stellar payments, as clean INR receipts.
          </h1>
          <p className="mt-2.5 text-sm text-[var(--muted)] sm:text-base">
            Paste a transaction hash — get a shareable receipt with sender,
            receiver, and the INR value on the transaction date. Clarity,
            not chain data.
          </p>
        </div>
      </div>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-14 pt-6">
        <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
          <section className="min-w-0 space-y-5 print-hidden">
            <TransactionInput
              value={hash}
              onChange={(value) => {
                setHash(value);
                clearInputError();
              }}
              onSubmit={() => handleSubmit()}
              isLoading={isLoading}
              error={inputError}
              network={network}
              samples={SAMPLE_TRANSACTIONS}
              onSampleClick={handleSampleClick}
              samplesDisabled={network === "mainnet"}
            />

            <AccountLookup
              network={network}
              disabled={isLoading}
              onSelectPayment={(selectedHash) => {
                setHash(selectedHash);
                void handleSubmit(selectedHash);
              }}
            />

            <RecentLookups
              recents={recents}
              disabled={isLoading}
              onClear={clearRecents}
              onSelect={(recent) => {
                if (recent.network !== network) setNetwork(recent.network);
                setHash(recent.hash);
                void handleSubmit(recent.hash, recent.network);
              }}
            />
          </section>

          <section className="min-w-0 space-y-4">
            {error ? (
              <div className="print-hidden" aria-live="assertive">
                <ErrorBanner
                  message={error}
                  details={errorDetails ?? undefined}
                  onRetry={handleSubmit}
                  isRetryDisabled={isLoading}
                />
              </div>
            ) : null}

            <ReceiptContainer
              receipt={receipt}
              purpose={purpose}
              onPurposeChange={setPurpose}
              isLoading={isLoading}
              onPrint={handlePrint}
              printRef={printRef}
            />
          </section>
        </div>
      </main>

      <footer className="print-hidden mx-auto w-full max-w-6xl px-6 pb-8 text-xs text-[var(--muted)]">
        Built for Stellar receipts (testnet &amp; mainnet). INR values are
        estimates using rates on the transaction date where available, not
        exchange quotes or tax documents.
      </footer>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-6 pt-16 text-sm text-[var(--muted)]">
          Loading receipt builder…
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
