type TransactionInputProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  error?: string | null;
};

export default function TransactionInput({
  value,
  onChange,
  onSubmit,
  isLoading,
  error,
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
        <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
          Testnet only
        </span>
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
        We only read data from Stellar testnet. No keys or signing required.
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
