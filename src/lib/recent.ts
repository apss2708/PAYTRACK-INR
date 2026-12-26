import type { StellarNetwork } from "./types";

/**
 * Recent lookups, stored only in this browser's localStorage.
 * Newest first, deduplicated by (hash, network), capped.
 */
export const RECENT_LOOKUPS_KEY = "paytrack.recentLookups.v1";
export const MAX_RECENT_LOOKUPS = 8;

export type RecentLookup = {
  hash: string;
  network: StellarNetwork;
  amount: string;
  assetCode: string;
  /** ISO timestamp of when the lookup was made (client clock). */
  at: string;
};

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function parseRecentLookups(raw: string | null): RecentLookup[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is RecentLookup => {
      if (typeof item !== "object" || item === null) return false;
      const r = item as Record<string, unknown>;
      return (
        typeof r.hash === "string" &&
        (r.network === "testnet" || r.network === "mainnet") &&
        typeof r.amount === "string" &&
        typeof r.assetCode === "string" &&
        typeof r.at === "string"
      );
    });
  } catch {
    return [];
  }
}

export function loadRecentLookups(
  storage: Pick<KeyValueStorage, "getItem"> | null | undefined
): RecentLookup[] {
  if (!storage) return [];
  try {
    return parseRecentLookups(storage.getItem(RECENT_LOOKUPS_KEY));
  } catch {
    return [];
  }
}

export function addRecentLookup(
  storage: KeyValueStorage,
  current: RecentLookup[],
  entry: RecentLookup
): RecentLookup[] {
  const next = [
    entry,
    ...current.filter((r) => !(r.hash === entry.hash && r.network === entry.network)),
  ].slice(0, MAX_RECENT_LOOKUPS);
  storage.setItem(RECENT_LOOKUPS_KEY, JSON.stringify(next));
  return next;
}

export function clearRecentLookups(storage: KeyValueStorage): [] {
  storage.removeItem(RECENT_LOOKUPS_KEY);
  return [];
}
