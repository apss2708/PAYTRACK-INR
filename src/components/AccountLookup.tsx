"use client";

import { useState } from "react";
import type { AccountPayment, StellarNetwork } from "@/lib/types";
import { ACCOUNT_REGEX } from "@/lib/validation";
import { buildAccountPaymentsCsv, downloadTextFile } from "@/lib/csv";
import { formatAmount, truncateAccount } from "@/lib/format";

type AccountLookupProps = {
  network: StellarNetwork;
  onSelectPayment: (hash: string) => void;
  disabled?: boolean;
};

export default function AccountLookup({
  network,
  onSelectPayment,
  disabled,
}: AccountLookupProps) {
  const [accountInput, setAccountInput] = useState("");
  const [loadedAccount, setLoadedAccount] = useState("");
  const [payments, setPayments] = useState<AccountPayment[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // History fetched on one network shouldn't be presented as the other's.
  // Render-phase reset (React's recommended pattern for prop changes).
  const [prevNetwork, setPrevNetwork] = useState(network);
  if (network !== prevNetwork) {
    setPrevNetwork(network);
    setPayments(null);
    setLoadedAccount("");
    setError(null);
  }

  const handleLookup = async () => {
    const account = accountInput.trim().toUpperCase();
    setError(null);

    if (!ACCOUNT_REGEX.test(account)) {
      setError("Enter a valid Stellar account ID (starts with G, 56 characters).");
      return;
    }

    setIsLoading(true);
    setPayments(null);
    try {
      if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "1") {
        const { fetchAccountClient } = await import("@/lib/clientData");
        const fetched = await fetchAccountClient(account, network, 20);
        setLoadedAccount(account);
        setPayments(fetched);
        return;
      }
      const response = await fetch(
        `/api/account/${account}?network=${network}&limit=20`
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? "Unable to fetch account history. Try again.");
        return;
      }
      setLoadedAccount(account);
      setPayments((data.payments ?? []) as AccountPayment[]);
    } catch (caught) {
      setError(
        caught instanceof Error && "status" in caught
          ? caught.message
          : "Network error. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (!payments || payments.length === 0) return;
    downloadTextFile(
      `PayTrack-${loadedAccount.slice(0, 8)}-history.csv`,
      buildAccountPaymentsCsv(loadedAccount, network, payments)
    );
  };

  return (
    <div>
      <h3 className="text-xl font-semibold text-[var(--rail-ink)]">
        Recent payments for an account
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-[var(--rail-muted)]">
        Paste a <span className="font-mono">G…</span> account ID to list its
        latest payment, path-payment, and funding operations. Click any row
        to open its full INR receipt.
      </p>

      <form
        className="mt-4"
        onSubmit={(event) => {
          event.preventDefault();
          void handleLookup();
        }}
      >
        <label
          htmlFor="account-id"
          className="block text-sm font-medium text-[var(--rail-ink)]"
        >
          Stellar account ID
        </label>
        <input
          id="account-id"
          name="account-id"
          autoComplete="off"
          spellCheck={false}
          className="mt-2 w-full rounded-xl border border-[var(--rail-stroke)] bg-[var(--rail-input)] px-4 py-3 font-mono text-xs text-[var(--rail-ink)] shadow-sm placeholder:text-[var(--rail-muted)] focus:border-[var(--accent-bright)] focus:outline-none focus:ring-2 focus:ring-[rgba(226,106,59,0.35)] disabled:opacity-60"
          placeholder="GAVY… (56 characters)"
          value={accountInput}
          onChange={(event) => setAccountInput(event.target.value)}
          disabled={isLoading || disabled}
          aria-invalid={Boolean(error)}
        />
        {error ? (
          <p role="alert" className="mt-3 text-sm font-medium text-red-300">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={isLoading || disabled}
          className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-strong)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-bright)]"
        >
          {isLoading ? "Fetching history…" : "Fetch recent payments"}
        </button>
      </form>

      {payments ? (
        <div className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[var(--rail-muted)]">
              {payments.length === 0
                ? "No payment operations found for this account."
                : `${payments.length} recent payment${payments.length === 1 ? "" : "s"} (newest first)`}
            </p>
            {payments.length > 0 ? (
              <button
                type="button"
                onClick={handleExportCsv}
                className="text-xs font-semibold text-[var(--accent-bright)] underline-offset-2 hover:underline cursor-pointer"
              >
                Export CSV
              </button>
            ) : null}
          </div>
          <ul className="mt-3 space-y-2">
            {payments.map((payment) => (
              <li key={`${payment.hash}-${payment.timestampUtc}-${payment.amount}`}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectPayment(payment.hash)}
                  className="w-full rounded-xl border border-[var(--rail-stroke)] bg-[var(--rail-input)] p-3 text-left transition hover:border-[var(--accent-bright)] hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-bright)] cursor-pointer"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--rail-ink)] tabular-nums">
                      {formatAmount(payment.amount, payment.asset.code)}
                    </span>
                    <span className="text-[10px] text-[var(--rail-muted)] tabular-nums">
                      {new Date(payment.timestampUtc).toLocaleDateString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </span>
                  <span className="mt-1 block font-mono text-[10px] text-[var(--rail-muted)]">
                    {truncateAccount(payment.from)} → {truncateAccount(payment.to)}
                  </span>
                  <span className="mt-0.5 block font-mono text-[10px] text-[var(--rail-muted)] truncate">
                    {payment.hash}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
