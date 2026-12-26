import { describe, it, expect } from "vitest";
import { NETWORKS, parseNetwork, isStellarNetwork } from "../src/lib/networks";
import { toPaymentRecord } from "../src/app/api/tx/[hash]/route";
import { checkRateLimit } from "../src/lib/rateLimit";

describe("networks", () => {
  it("parses valid networks and defaults to testnet", () => {
    expect(parseNetwork("mainnet")).toBe("mainnet");
    expect(parseNetwork("testnet")).toBe("testnet");
    expect(parseNetwork("bogus")).toBe("testnet");
    expect(parseNetwork(null)).toBe("testnet");
    expect(isStellarNetwork("mainnet")).toBe(true);
    expect(isStellarNetwork("devnet")).toBe(false);
  });

  it("each network has a distinct passphrase and explorer URL", () => {
    expect(NETWORKS.testnet.passphrase).toContain("Test SDF");
    expect(NETWORKS.mainnet.passphrase).toContain("Public Global");
    expect(NETWORKS.mainnet.explorerTxUrl("abc")).toContain("/public/tx/abc");
    expect(NETWORKS.testnet.explorerTxUrl("abc")).toContain("/testnet/tx/abc");
  });
});

describe("toPaymentRecord", () => {
  it("accepts path payments (amount = received amount)", () => {
    const record = toPaymentRecord({
      type: "path_payment_strict_receive",
      from: "GA_SENDER",
      to: "GB_RECEIVER",
      amount: "10.5",
      asset_type: "native",
    } as never);
    expect(record?.amount).toBe("10.5");
    expect(record?.to).toBe("GB_RECEIVER");
  });

  it("maps create_account funding to a native payment", () => {
    const record = toPaymentRecord({
      type: "create_account",
      account: "GB_NEW",
      funder: "GA_FUNDER",
      starting_balance: "5",
      from: "",
      to: "",
      amount: "",
      asset_type: "native",
    } as never);
    expect(record).toMatchObject({
      from: "GA_FUNDER",
      to: "GB_NEW",
      amount: "5",
      asset_type: "native",
    });
  });

  it("rejects non-payment operations", () => {
    expect(
      toPaymentRecord({
        type: "manage_offer",
        from: "A",
        to: "B",
        amount: "1",
        asset_type: "native",
      })
    ).toBeNull();
  });
});

describe("checkRateLimit", () => {
  it("allows up to the limit in a window, then blocks", () => {
    const key = `test-${Math.random()}`;
    const now = 1_700_000_000_000;
    for (let i = 0; i < 60; i++) {
      expect(checkRateLimit(key, now + i)).toBe(true);
    }
    expect(checkRateLimit(key, now + 60)).toBe(false);
    // After the window slides past the earliest hits, requests pass again.
    expect(checkRateLimit(key, now + 61_000)).toBe(true);
  });
});
