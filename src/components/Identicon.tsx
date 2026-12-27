import { identiconFor } from "@/lib/identicon";

/** Deterministic avatar for a Stellar account (see lib/identicon). */
export default function Identicon({
  account,
  size = 36,
}: {
  account: string;
  size?: number;
}) {
  const spec = identiconFor(account);

  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 5 5"
      className="shrink-0 rounded-full border border-[var(--stroke)]"
      style={{ background: spec.background }}
    >
      <title>{account}</title>
      {spec.cells.map((on, i) =>
        on ? (
          <rect
            key={i}
            x={i % 5}
            y={Math.floor(i / 5)}
            width={1}
            height={1}
            fill={spec.foreground}
          />
        ) : null
      )}
    </svg>
  );
}
