export const modes = ["devnet", "paper", "mainnet-read-only"] as const;
export type Mode = (typeof modes)[number];
export type Outcome = "YES" | "NO";

export interface Provenance {
  source: string;
  network: "solana-devnet" | "solana-mainnet" | "paper";
  observedAt: string;
  freshness: "live" | "stale" | "unavailable";
  staleAt?: string;
}

interface MarketBase {
  id: string;
  title: string;
  provenance: Provenance;
}

export interface PredictionMarket extends MarketBase {
  type: "prediction";
  expiry: string;
  resolution: "unresolved" | "YES" | "NO";
  status: "active" | "expired" | "resolved";
  yesPrice: number;
  noPrice: number;
  liquidity: {
    yesReserveRaw: string;
    noReserveRaw: string;
  };
}

export interface PerpetualMarket extends MarketBase {
  type: "perpetual";
  oraclePrice: number;
  lastFill: number;
  fundingQuotePerBase: number;
  fundingTime: number;
  status: string;
}

export type Market = PredictionMarket | PerpetualMarket;
export interface TradeQuote {
  marketId: string;
  outcome: Outcome;
  inputRaw: string;
  outputRaw: string;
  feeRaw: string;
  minimumOutputRaw: string;
  slippageBps: number;
  provenance: Provenance;
}

export interface MarketAdapter<T extends Market> {
  discover(): Promise<{ markets: T[]; provenance: Provenance }>;
}

export interface PredictionAdapter extends MarketAdapter<PredictionMarket> {
  quote(id: string, outcome: Outcome, amount: string, action?: "buy" | "sell"): Promise<TradeQuote>;
}

export interface Check {
  state: "ready" | "unavailable" | "error";
  detail: string;
}


