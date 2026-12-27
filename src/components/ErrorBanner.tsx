type ErrorBannerProps = {
  message: string;
  details?: string[];
  onRetry?: () => void;
  isRetryDisabled?: boolean;
};

export default function ErrorBanner({
  message,
  details,
  onRetry,
  isRetryDisabled,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="font-medium">{message}</p>
        {onRetry ? (
          <button
            type="button"
            className="rounded-full border border-red-200 bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-red-700 transition hover:border-red-300 hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={onRetry}
            disabled={isRetryDisabled}
          >
            Try again
          </button>
        ) : null}
      </div>
      {details && details.length ? (
        <details className="mt-3 text-xs text-red-700/80">
          <summary className="cursor-pointer font-semibold text-red-700">
            Tech info (for devs)
          </summary>
          <div className="mt-2 space-y-1">
            {details.map((detail) => (
              <p key={detail}>{detail}</p>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}
