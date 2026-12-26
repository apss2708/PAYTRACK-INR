"use client";

import { Suspense } from "react";
import TransactionInput from "@/components/TransactionInput";
import AccountLookup from "@/components/AccountLookup";
import ReceiptContainer from "@/components/ReceiptContainer";
import ErrorBanner from "@/components/ErrorBanner";
import { useTransactionReceipt } from "@/hooks/useTransactionReceipt";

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
    printRef,
    handleSubmit,
    handleSampleClick,
    handlePrint,
  } = useTransactionReceipt();

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 right-[-120px] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle_at_center,rgba(226,106,59,0.35),rgba(226,106,59,0))] blur-3xl print-hidden"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 left-[-80px] h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle_at_center,rgba(44,106,79,0.28),rgba(44,106,79,0))] blur-3xl print-hidden"
      />

      <header className="print-hidden relative z-10 mx-auto w-full max-w-6xl px-6 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent)] text-sm font-semibold text-white">
              PT
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">
                PayTrack INR
              </p>
              <p
                className="text-lg font-semibold"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Stellar receipt builder
              </p>
            </div>
          </div>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              network === "mainnet"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {network === "mainnet" ? "Mainnet" : "Testnet demo"}
          </span>
        </div>

        <div className="mt-10 max-w-2xl">
          <h1
            className="text-4xl font-semibold leading-tight sm:text-5xl text-balance"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Turn Stellar payments into clean INR receipts.
          </h1>
          <p className="mt-4 text-base text-[var(--muted)] sm:text-lg">
            Paste a transaction hash to get a shareable summary with sender,
            receiver, asset, and an INR estimate. Built for Indian users who
            want clarity, not chain data.
          </p>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-16 pt-10">
        <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
          <section className="space-y-6 print-hidden">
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
              onNetworkChange={setNetwork}
            />

            <AccountLookup
              network={network}
              disabled={isLoading}
              onSelectPayment={(selectedHash) => {
                setHash(selectedHash);
                void handleSubmit(selectedHash);
              }}
            />

            <div className="surface-card rounded-3xl p-6">
              <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
                Quick Demo
              </p>
              <h3 className="mt-2 text-lg font-semibold" style={{ fontFamily: "var(--font-display)" }}>
                Try sample transactions
              </h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Click a sample hash to test the receipt builder immediately.
                {network === "mainnet"
                  ? " Samples are testnet hashes — switch back to Testnet to use them."
                  : ""}
              </p>
              <div className="mt-4 space-y-3">
                <button
                  type="button"
                  onClick={() => handleSampleClick("edb24a2188d3550ee21dbb918285b72027f1403a22dde745ea6cbcbb346b1478")}
                  className="w-full text-left rounded-xl border border-[var(--stroke)] bg-white p-3 hover:border-[var(--accent)] hover:bg-orange-50/20 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] group"
                  disabled={isLoading || network === "mainnet"}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--ink)]">XLM Payment (Active)</span>
                    <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded-md font-semibold">Success</span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-[var(--muted)] truncate">
                    edb24a2188d3550ee21dbb918285b72027f1403a22dde745ea6cbcbb346b1478
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleSampleClick("1e185fadc819948372d9ba583de78e2548fc5344c0e817631d100314a3f9de82")}
                  className="w-full text-left rounded-xl border border-[var(--stroke)] bg-white p-3 hover:border-[var(--accent)] hover:bg-orange-50/20 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] group"
                  disabled={isLoading || network === "mainnet"}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--ink)]">XLM Payment (Active 2)</span>
                    <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded-md font-semibold">Success</span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-[var(--muted)] truncate">
                    1e185fadc819948372d9ba583de78e2548fc5344c0e817631d100314a3f9de82
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleSampleClick("119fe40ec7aaac51280a3984eb5ddfde375d5f7584512cf525aaf2d5b935d464")}
                  className="w-full text-left rounded-xl border border-[var(--stroke)] bg-white p-3 hover:border-red-400 hover:bg-red-50/20 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] group"
                  disabled={isLoading || network === "mainnet"}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--ink)]">Smart Contract Tx (Other Op)</span>
                    <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded-md font-semibold">Unsupported Op</span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-[var(--muted)] truncate">
                    119fe40ec7aaac51280a3984eb5ddfde375d5f7584512cf525aaf2d5b935d464
                  </p>
                </button>
              </div>
            </div>

            <div className="surface-card rounded-3xl p-6">
              <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
                How it works
              </p>
              <div className="mt-4 space-y-4 text-sm text-[var(--muted)]">
                <div>
                  <p className="text-base font-semibold text-[var(--ink)]">
                    1. Paste a hash
                  </p>
                  <p className="mt-1">
                    We validate it and fetch the payment data from Horizon
                    testnet.
                  </p>
                </div>
                <div>
                  <p className="text-base font-semibold text-[var(--ink)]">
                    2. Add a purpose
                  </p>
                  <p className="mt-1">
                    Include a note like invoice, tuition, or monthly support.
                  </p>
                </div>
                <div>
                  <p className="text-base font-semibold text-[var(--ink)]">
                    3. Print or share
                  </p>
                  <p className="mt-1">
                    Save as PDF using your browser. No logins or storage.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            {error ? (
              <div className="print-hidden">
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

      <footer className="print-hidden mx-auto w-full max-w-6xl px-6 pb-10 text-xs text-[var(--muted)]">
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
