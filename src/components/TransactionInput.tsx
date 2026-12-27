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

/** Rail-native lookup form (dark command panel — see DESIGN.md). */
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
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <h2 className="text-xl font-semibold text-[var(--rail-ink)]">
        Paste a Stellar hash
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-[var(--rail-muted)]">
        {network === "mainnet"
          ? "Mainnet: anyone can verify this on the explorer. INR values are estimates, not exchange quotes."
          : "Testnet demo data. Switch to Mainnet in the top bar for real transactions."}{" "}
        No keys or signing required.
      </p>

      <label
        htmlFor="tx-hash"
        className="mt-5 block text-sm font-medium text-[var(--rail-ink)]"
      >
        Transaction hash
      </label>
      <input
        id="tx-hash"
        name="tx-hash"
        autoComplete="off"
        className="mt-2 w-full rounded-xl border border-[var(--rail-stroke)] bg-[var(--rail-input)] px-4 py-3 font-mono text-xs text-[var(--rail-ink)] shadow-sm placeholder:text-[var(--rail-muted)] focus:border-[var(--accent-bright)] focus:outline-none focus:ring-2 focus:ring-[rgba(226,106,59,0.35)] disabled:opacity-60"
        placeholder="e.g. edb24a2188d3…"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        aria-invalid={Boolean(error)}
        disabled={isLoading}
      />

      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-300">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-strong)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-bright)]"
        disabled={isLoading}
      >
        {isLoading ? "Fetching receipt…" : "Fetch details →"}
      </button>

      {samples && samples.length > 0 && onSampleClick ? (
        <div className="mt-5">
          <p className="text-[11px] font-medium text-[var(--rail-muted)]">
            Try a sample
            {samplesDisabled
              ? " (testnet hashes — switch back to Testnet)"
              : ""}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {samples.map((sample) => (
              <button
                key={sample.hash}
                type="button"
                disabled={isLoading || samplesDisabled}
                onClick={() => onSampleClick(sample.hash)}
                title={sample.hash}
                className="rounded-full border border-[var(--rail-stroke)] bg-[var(--rail-input)] px-2.5 py-1 text-[11px] font-semibold text-[var(--rail-ink)] transition hover:border-[var(--accent-bright)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-bright)] cursor-pointer"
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
