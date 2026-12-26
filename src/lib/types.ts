export type StellarNetwork = "testnet" | "mainnet";

export type AssetInfo = {
  type: "native" | "credit_alphanum4" | "credit_alphanum12";
  code: string;
  issuer?: string;
};

export type FxRateInfo = {
  baseAsset: string;
  baseToUsd?: number;
  baseToUsdSource?: string;
  usdToInr: number;
  usdToInrSource?: string;
  /** "historical" = rate on the transaction date; "current" = at lookup. */
  rateMode?: "historical" | "current";
  asOf: string;
};

export type TxReceipt = {
  hash: string;
  network: StellarNetwork;
  ledger: number;
  timestampUtc: string;
  timestampIst: string;
  from: string;
  to: string;
  amount: string;
  asset: AssetInfo;
  amountInInr?: number;
  fxRateInfo?: FxRateInfo;
  purpose?: string;
  status: "success" | "failed" | "unknown";
  /** Fee charged in stroops (1 XLM = 10^7 stroops), as reported by Horizon. */
  feeCharged?: string;
  memo?: string;
  memoType?: string;
  operationCount?: number;
};

/** One row of an account's recent payment history. */
export type AccountPayment = {
  hash: string;
  type: string;
  timestampUtc: string;
  from: string;
  to: string;
  amount: string;
  asset: AssetInfo;
};
