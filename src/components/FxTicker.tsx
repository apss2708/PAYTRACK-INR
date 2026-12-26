"use client";

import { useEffect, useState } from "react";

type FxSnapshot = {
  xlmUsd: number | null;
  usdToInr: number;
  xlmInr: number | null;
};

const REFRESH_MS = 60_000;

function formatUsd(n: number): string {
  return n < 1 ? n.toFixed(4) : n.toFixed(2);
}

function formatInr(n: number): string {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

/**
 * Live-rate chip for the header. Display context only — receipts use
 * transaction-date rates. Hides itself silently if rates are unavailable.
 */
export default function FxTicker() {
  const [snapshot, setSnapshot] = useState<FxSnapshot | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "1") {
          const { fetchFxSnapshotClient } = await import("@/lib/clientData");
          const data = await fetchFxSnapshotClient();
          if (!cancelled) setSnapshot(data);
          return;
        }
        const res = await fetch("/api/fx");
        if (!res.ok) return;
        const data = (await res.json()) as FxSnapshot;
        if (!cancelled && typeof data.usdToInr === "number") {
          setSnapshot(data);
        }
      } catch {
        // Ticker is decorative context; stay silent on failure.
      }
    };

    void load();
    const id = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  if (!snapshot) return null;

  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border border-[var(--stroke)] bg-white/70 px-3 py-1 text-xs text-[var(--muted)] tabular-nums"
      title="Live rates for context. Receipts use the rate on the transaction date."
    >
      <span
        aria-hidden
        className="h-1.5 w-1.5 rounded-full bg-emerald-500 motion-safe:animate-pulse"
      />
      {snapshot.xlmInr !== null ? (
        <span>
          XLM <span className="font-semibold text-[var(--ink)]">₹{formatInr(snapshot.xlmInr)}</span>
        </span>
      ) : null}
      {snapshot.xlmUsd !== null ? (
        <span>
          ${formatUsd(snapshot.xlmUsd)}
        </span>
      ) : null}
      <span className="hidden sm:inline">USD→INR {formatInr(snapshot.usdToInr)}</span>
    </span>
  );
}
