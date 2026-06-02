import { Horizon } from "@stellar/stellar-sdk";

const HORIZON_URL =
  process.env.HORIZON_URL ?? "https://horizon-testnet.stellar.org";

export const stellarServer = new Horizon.Server(HORIZON_URL);
