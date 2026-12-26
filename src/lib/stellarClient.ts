import { Horizon } from "@stellar/stellar-sdk";
import { NETWORKS } from "./networks";
import type { StellarNetwork } from "./types";

const TESTNET_URL = process.env.HORIZON_URL ?? NETWORKS.testnet.horizonUrl;
const MAINNET_URL = process.env.HORIZON_MAINNET_URL ?? NETWORKS.mainnet.horizonUrl;

function horizonUrlFor(network: StellarNetwork): string {
  return network === "mainnet" ? MAINNET_URL : TESTNET_URL;
}

const servers = new Map<StellarNetwork, Horizon.Server>();

/** Lazily creates (and caches) one Horizon client per network. */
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
