import type { StellarNetwork } from "@/lib/types";

type TransactionInputProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  error?: string | null;
  network: StellarNetwork;
  onNetworkChange: (network: StellarNetwork) => void;
};

const NETWORK_OPTIONS: { id: StellarNetwork; label: string }[] = [
  { id: "testnet", label: "Testnet" },
  { id: "mainnet", label: "Mainnet" },
];

export default function TransactionInput({
  value,
  onChange,
  onSubmit,
  isLoading,
  error,
  network,
  onNetworkChange,
}: TransactionInputProps) {
  return (
    <form
      className="surface-card rounded-3xl p-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
            Transaction lookup
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-balance" style={{
            fontFamily: "var(--font-display)",
          }}>
            Paste a Stellar hash
          </h2>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
            network === "mainnet"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {network === "mainnet" ? "Mainnet" : "Testnet"}
        </span>
      </div>

      <div
        role="group"
        aria-label="Stellar network"
        className="mt-5 grid grid-cols-2 gap-1 rounded-2xl border border-[var(--stroke)] bg-neutral-50 p-1"
      >
        {NETWORK_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={network === option.id}
            onClick={() => onNetworkChange(option.id)}
            disabled={isLoading}
            className={`rounded-xl px-3 py-2 text-sm font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 ${
              network === option.id
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
      {network === "mainnet" ? (
        <p className="mt-2 text-xs text-[var(--muted)]">
          Mainnet receipts are verifiable by anyone on the explorer. INR
          values remain estimates, not exchange quotes.
        </p>
      ) : null}

      <label
        htmlFor="tx-hash"
        className="mt-6 block text-sm font-medium text-[var(--muted)]"
      >
        Transaction hash
      </label>
      <input
        id="tx-hash"
        name="tx-hash"
        autoComplete="off"
        className="mt-2 w-full rounded-2xl border border-[var(--stroke)] bg-white px-4 py-3 text-sm text-[var(--ink)] shadow-sm focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[rgba(226,106,59,0.25)]"
        placeholder="e.g. edb24a2188d3…"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        aria-invalid={Boolean(error)}
        disabled={isLoading}
      />
      <p className="mt-2 text-xs text-[var(--muted)]">
        We only read data from Stellar {network}. No keys or signing required.
      </p>

      {error ? (
        <p className="mt-3 text-sm font-medium text-red-700">{error}</p>
      ) : null}

      <button
        type="submit"
        className="mt-5 inline-flex w-full items-center justify-center rounded-2xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isLoading}
      >
        {isLoading ? "Fetching receipt…" : "Fetch details"}
      </button>
    </form>
  );
}
