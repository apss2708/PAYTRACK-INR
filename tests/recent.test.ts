import { describe, it, expect } from "vitest";
import {
  addRecentLookup,
  clearRecentLookups,
  loadRecentLookups,
  parseRecentLookups,
  MAX_RECENT_LOOKUPS,
  type RecentLookup,
} from "../src/lib/recent";

function fakeStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

const entry = (hash: string, network: RecentLookup["network"] = "testnet") => ({
  hash,
  network,
  amount: "2.5",
  assetCode: "XLM",
  at: "2026-12-26T10:00:00Z",
});

describe("recent lookups", () => {
  it("adds newest-first, dedupes by hash+network, persists", () => {
    const storage = fakeStorage();
    let list = addRecentLookup(storage, [], entry("h1"));
    list = addRecentLookup(storage, list, entry("h2"));
    expect(list.map((r) => r.hash)).toEqual(["h2", "h1"]);

    // Same hash on same network replaces instead of duplicating.
    list = addRecentLookup(storage, list, entry("h1"));
    expect(list.map((r) => r.hash)).toEqual(["h1", "h2"]);

    // Same hash on a different network is a distinct entry.
    list = addRecentLookup(storage, list, entry("h1", "mainnet"));
    expect(list).toHaveLength(3);

    // Newest first: h1(mainnet), then h1(testnet) from the dedupe step, then h2.
    expect(loadRecentLookups(storage).map((r) => r.hash)).toEqual([
      "h1",
      "h1",
      "h2",
    ]);
  });

  it("caps at MAX_RECENT_LOOKUPS", () => {
    const storage = fakeStorage();
    let list: RecentLookup[] = [];
    for (let i = 0; i < MAX_RECENT_LOOKUPS + 3; i++) {
      list = addRecentLookup(storage, list, entry(`h${i}`));
    }
    expect(list).toHaveLength(MAX_RECENT_LOOKUPS);
    expect(list[0].hash).toBe(`h${MAX_RECENT_LOOKUPS + 2}`);
  });

  it("clears storage", () => {
    const storage = fakeStorage();
    addRecentLookup(storage, [], entry("h1"));
    expect(clearRecentLookups(storage)).toEqual([]);
    expect(loadRecentLookups(storage)).toEqual([]);
  });

  it("tolerates corrupt or malformed stored data", () => {
    expect(parseRecentLookups("nope")).toEqual([]);
    expect(parseRecentLookups("{}")).toEqual([]);
    expect(
      parseRecentLookups(
        JSON.stringify([
          { hash: "ok", network: "testnet", amount: "1", assetCode: "XLM", at: "2026-01-01T00:00:00Z" },
          { hash: 42, network: "mars", amount: "1" },
          null,
        ])
      )
    ).toHaveLength(1);
    expect(loadRecentLookups(null)).toEqual([]);
  });
});
