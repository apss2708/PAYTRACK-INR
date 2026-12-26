import type { StellarNetwork } from "@/lib/types";

export type SampleTransaction = {
  label: string;
  hash: string;
};

type TransactionInputProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  error?: string | null;
  network: StellarNetwork;
  samples?: SampleTransaction[];
  onSampleClick?: (hash: string) => void;
  samplesDisabled?: boolean;
};

export default function TransactionInput({
  value,
  onChange,
  onSubmit,
  isLoading,
  error,
  network,
  samples,
  onSampleClick,
  samplesDisabled,
}: TransactionInputProps) {
  return (
    <form
      className="surface-card rounded-3xl p-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div>
        <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
          Transaction lookup
        </p>
        <h2
          className="mt-2 text-2xl font-semibold text-balance"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Paste a Stellar hash
        </h2>
      </div>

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
        {network === "mainnet"
          ? "Mainnet: anyone can verify this on the explorer. INR values are estimates, not exchange quotes."
          : "Testnet demo data. Switch to Mainnet in the top bar for real transactions."}{" "}
        No keys or signing required.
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

      {samples && samples.length > 0 && onSampleClick ? (
        <div className="mt-4">
          <p className="text-[11px] font-medium text-[var(--muted)]">
            Try a sample
            {samplesDisabled ? " (testnet hashes — switch back to Testnet)" : ""}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {samples.map((sample) => (
              <button
                key={sample.hash}
                type="button"
                disabled={isLoading || samplesDisabled}
                onClick={() => onSampleClick(sample.hash)}
                title={sample.hash}
                className="rounded-full border border-[var(--stroke)] bg-white px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </form>
  );
}
