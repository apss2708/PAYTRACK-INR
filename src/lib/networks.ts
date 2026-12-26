import type { StellarNetwork } from "./types";

/**
 * Single source of truth for network configuration.
 * Client-safe: no secrets, no server-only imports. Horizon URL can be
 * overridden server-side via HORIZON_URL / HORIZON_MAINNET_URL.
 */
export type NetworkConfig = {
  id: StellarNetwork;
  label: string;
  horizonUrl: string;
  passphrase: string;
  explorerTxUrl: (hash: string) => string;
};

export const NETWORKS: Record<StellarNetwork, NetworkConfig> = {
  testnet: {
    id: "testnet",
    label: "Stellar testnet",
    horizonUrl: "https://horizon-testnet.stellar.org",
    passphrase: "Test SDF Network ; September 2015",
    explorerTxUrl: (hash) => `https://stellar.expert/explorer/testnet/tx/${hash}`,
  },
  mainnet: {
    id: "mainnet",
    label: "Stellar mainnet",
    horizonUrl: "https://horizon.stellar.org",
    passphrase: "Public Global Stellar Network ; September 2015",
    explorerTxUrl: (hash) => `https://stellar.expert/explorer/public/tx/${hash}`,
  },
};

export const DEFAULT_NETWORK: StellarNetwork = "testnet";

export function isStellarNetwork(value: string | null | undefined): value is StellarNetwork {
  return value === "testnet" || value === "mainnet";
}

export function parseNetwork(value: string | null | undefined): StellarNetwork {
  return isStellarNetwork(value) ? value : DEFAULT_NETWORK;
}
