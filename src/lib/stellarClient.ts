import { Horizon } from "@stellar/stellar-sdk";
import { NETWORKS, type NetworkConfig } from "./networks";
import type { StellarNetwork } from "./types";

const TESTNET_URL = process.env.HORIZON_URL ?? NETWORKS.testnet.horizonUrl;
const MAINNET_URL = process.env.HORIZON_MAINNET_URL ?? NETWORKS.mainnet.horizonUrl;

function horizonUrlFor(network: StellarNetwork): string {
  return network === "mainnet" ? MAINNET_URL : TESTNET_URL;
}

const servers = new Map<StellarNetwork, Horizon.Server>();

export function createStellarClient(
  network: StellarNetwork = "testnet"
): Horizon.Server {
  let server = servers.get(network);
  if (!server) {
    server = new Horizon.Server(horizonUrlFor(network));
    servers.set(network, server);
  }
  return server;
}

/** Backwards-compatible default (testnet). */
export const stellarServer = createStellarClient("testnet");

export function networkPassphrase(network: StellarNetwork): string {
  return NETWORKS[network].passphrase;
}

export type { NetworkConfig };
