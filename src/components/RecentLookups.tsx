"use client";

import type { RecentLookup } from "@/lib/recent";
import { formatAmount, truncateAccount } from "@/lib/format";

type RecentLookupsProps = {
  recents: RecentLookup[];
  onSelect: (recent: RecentLookup) => void;
  onClear: () => void;
  disabled?: boolean;
};

function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

/** Recently fetched receipts (this device only). Renders nothing when empty. */
export default function RecentLookups({
  recents,
  onSelect,
  onClear,
  disabled,
}: RecentLookupsProps) {
  if (recents.length === 0) return null;

  return (
    <div className="surface-card rounded-3xl p-5 print-hidden">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
          Recent lookups
        </p>
        <button
          type="button"
          onClick={onClear}
          disabled={disabled}
          className="text-xs font-semibold text-[var(--muted)] underline-offset-2 transition hover:text-red-700 hover:underline disabled:opacity-50 cursor-pointer"
        >
          Clear all
        </button>
      </div>
      <ul className="mt-3 space-y-2">
        {recents.map((recent) => (
          <li key={`${recent.network}-${recent.hash}`}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelect(recent)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--stroke)] bg-white px-3 py-2.5 text-left transition hover:border-[var(--accent)] hover:bg-orange-50/20 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
            >
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-[var(--ink)] tabular-nums">
                  {formatAmount(recent.amount, recent.assetCode)}
                </span>
                <span className="block truncate font-mono text-[10px] text-[var(--muted)]">
                  {truncateAccount(recent.hash)}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span
                  className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${
                    recent.network === "mainnet"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}
                >
                  {recent.network === "mainnet" ? "Mainnet" : "Testnet"}
                </span>
                <span className="text-[10px] text-[var(--muted)] tabular-nums">
                  {formatWhen(recent.at)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-[var(--muted)]">
        Stored only in this browser. Clearing site data removes them.
      </p>
    </div>
  );
}
