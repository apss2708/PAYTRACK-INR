export type AssetInfo = {
  type: "native" | "credit_alphanum4" | "credit_alphanum12";
  code: string;
  issuer?: string;
};

export type FxRateInfo = {
  baseAsset: string;
  baseToUsd?: number;
  usdToInr: number;
  asOf: string;
};

export type TxReceipt = {
  hash: string;
  network: "testnet";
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
};
