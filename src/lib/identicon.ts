/**
 * Deterministic identicon for a Stellar account: same account always
 * renders the same symmetric 5x5 pattern and hue pair, so senders and
 * receivers are visually distinguishable at a glance (no network calls,
 * no images). Pure functions — unit-tested.
 */

export type IdenticonSpec = {
  /** Two CSS colours derived from the account string. */
  foreground: string;
  background: string;
  /** 25 booleans, row-major, left-right symmetric. */
  cells: boolean[];
};

function hashAccount(account: string): number {
  // FNV-1a (32-bit) — simple, stable across runs/platforms.
  let h = 0x811c9dc5;
  for (let i = 0; i < account.length; i++) {
    h ^= account.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

export function identiconFor(account: string): IdenticonSpec {
  let seed = hashAccount(account || "unknown");

  const nextByte = () => {
    // xorshift32
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    seed >>>= 0;
    return seed & 0xff;
  };

  const hueA = nextByte() % 360;
  const hueB = (hueA + 40 + (nextByte() % 80)) % 360;

  // 5x5 grid, mirror left half (cols 0..2) onto right (cols 4..2).
  const cells: boolean[] = Array.from({ length: 25 }, () => false);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 3; col++) {
      const on = nextByte() % 2 === 0;
      cells[row * 5 + col] = on;
      cells[row * 5 + (4 - col)] = on;
    }
  }

  return {
    foreground: `hsl(${hueA} 55% 42%)`,
    background: `hsl(${hueB} 65% 90%)`,
    cells,
  };
}
