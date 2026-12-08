import {
  defaults,
  unitPrice,
  quoteAgeExceeded,
  positiveBudgetExceeded,
  acceptableSlippage,
} from "./risk-settings.ts";
import { parseAmount } from "./amount.ts";
import type { TradePreview } from "./trading";
import type { PredictionMarket, PerpetualMarket } from "./domain";

export const demoWallet = "E6fapf1EyLvYcDVUH1Fm94kDuxeBduf96VqY6AwwKZkg";
export type TraderWallet = string;
export type FollowRelationship = { wallet: TraderWallet };
export type WatchlistItem = { id: string; kind: "trade" | "market" };
export type Notification = { id: string; text: string };
type Observation = {
  id: string;
  wallet: string;
  market: string;
  network: "solana-devnet";
  observedAt: number;
  source: string;
};
export type PredictionActivity = Observation & {
  type: "prediction";
  protocol: "PREDICT";
  action: "buy" | "sell" | "claim";
  outcome: "YES" | "NO";
  signature: string;
  time: number;
  tokens: string | null;
  cash: string | null;
  entry: number | null;
};
export type PerpPosition = Observation & {
  type: "perpetual";
  protocol: "Velocity";
  direction: "LONG" | "SHORT";
  size: string;
  entry: number | null;
};
export type TraderActivity = PredictionActivity | PerpPosition;
export type TraderPosition =
  | PerpPosition
  | { type: "prediction"; market: string; YES: string; NO: string };
export type TraderPerformance = { observedTrades: number; realizedPnl: null };
export interface TraderProfile {
  wallet: string;
  verified: boolean;
  activity: PredictionActivity[];
  positions: TraderPosition[];
  warnings: string[];
  observedAt: number;
  performance: TraderPerformance;
}
export type SocialFeedItem =
  | TraderActivity
  | PredictionMarket
  | PerpetualMarket;
export interface RiskAssessment {
  inputs?: {
    input: string;
    output: string;
    minimum: string;
    fee: string;
    available: string;
    quoteTime: number;
    expires: number;
    impactPercent?: number | null;
    limits?: typeof defaults;
  };
  classification?: string;
  passed?: string[];
  sources?: string[];
  level: "high" | "review" | "normal";
  warnings: string[];
  blocking: string[];
  missing: string[];
  original: number | null;
  current: number;
  disadvantage: number | null;
  ageSeconds: number;
  timestamp: number;
}
export type CopyTradeIntent = Pick<
  PredictionActivity,
  | "wallet"
  | "market"
  | "id"
  | "signature"
  | "entry"
  | "time"
  | "outcome"
  | "action"
>;
export type CopyTradePreview = {
  source: CopyTradeIntent;
  risk: RiskAssessment;
};
export type CopyTradeReceipt = CopyTradePreview & { timestamp: number };
export function disadvantage(
  original: number,
  current: number,
  side: "LONG" | "SHORT" | "buy" | "sell",
) {
  return (
    ((side === "SHORT" || side === "sell"
      ? original - current
      : current - original) /
      original) *
    100
  );
}
export function assess(
  source: CopyTradeIntent,
  p: TradePreview,
  now = Date.now(),
  limits = defaults,
): RiskAssessment {
  const current = unitPrice(p.input, p.out) ?? 0;
  const ageSeconds = Math.max(0, (now - source.time) / 1000);
  const original =
    source.entry && Number.isFinite(source.entry) && source.entry > 0
      ? source.entry
      : null;
  const deviation =
    original && original > 0 ? disadvantage(original, current, "buy") : null;
  const blocking: string[] = [];
  if (
    p.intent.market !== source.market ||
    p.intent.outcome !== source.outcome ||
    p.intent.action !== "buy" ||
    source.action !== "buy" ||
    p.intent.mode !== "devnet"
  )
    blocking.push("Market, side or network mismatch.");
  const raw = (v: string) => (/^\d{1,16}$/.test(v) ? BigInt(v) : -1n);
  try {
    if (BigInt(parseAmount(p.intent.amount)) !== raw(p.input))
      blocking.push("Amount changed. Refresh the quote.");
  } catch {
    blocking.push("Invalid amount.");
  }
  if (positiveBudgetExceeded(Number(raw(p.input)), limits.amount))
    blocking.push("Trade amount exceeds your limit.");
  if (deviation !== null && deviation > limits.disadvantage)
    blocking.push("Entry disadvantage exceeds your limit.");
  if (!acceptableSlippage(100, limits.slippage))
    blocking.push("The 1% protected quote exceeds your slippage limit.");
  if (quoteAgeExceeded(p.timestamp, now, limits.age))
    blocking.push("Quote exceeds your maximum age.");
  if (p.position.winner || p.expires <= now)
    blocking.push("Market resolved or preview expired.");
  if (
    raw(p.input) <= 0n ||
    raw(p.input) > raw(p.position.usdc) ||
    p.position.sol < p.rent + p.networkFee
  )
    blocking.push("Insufficient balance.");
  if (!current || raw(p.min) <= 0n || raw(p.min) !== (raw(p.out) * 99n) / 100n)
    blocking.push("Invalid protected quote.");
  const warnings: string[] = [];
  if (p.impactPercent !== null && p.impactPercent > limits.disadvantage)
    warnings.push(
      "Size-specific pool impact exceeds your entry-disadvantage threshold.",
    );
  if (ageSeconds > 3600) warnings.push("Original trade is over one hour old.");
  if (deviation !== null && deviation > 0)
    warnings.push("Current fee-inclusive entry is more expensive.");
  const missing = original === null ? ["Original entry unavailable."] : [];
  return {
    classification: blocking.length
      ? "Blocked"
      : missing.length
        ? "Insufficient information"
        : warnings.length
          ? "Moderate observed risk"
          : "Low observed risk",
    passed: [
      !blocking.some((b) => b.includes("mismatch") || b.includes("resolved")) &&
        "Market and side matched",
      !blocking.some(
        (b) =>
          b.includes("balance") || b.includes("amount") || b.includes("Amount"),
      ) && "Balance and amount checked",
      !blocking.some(
        (b) =>
          b.includes("quote") || b.includes("age") || b.includes("expired"),
      ) && "Quote protection checked",
    ].filter((x): x is string => !!x),
    sources: [
      "Confirmed source transaction " + source.signature,
      "PREDICT devnet simulation at slot " + p.simulationSlot,
    ],
    level: blocking.length
      ? "high"
      : warnings.length || missing.length
        ? "review"
        : "normal",
    inputs: {
      input: p.input,
      output: p.out,
      minimum: p.min,
      fee: p.fee,
      available: p.position.usdc,
      limits: { ...limits },
      impactPercent: p.impactPercent,
      quoteTime: p.timestamp,
      expires: p.expires,
    },
    warnings,
    missing,
    blocking,
    current,
    original,
    disadvantage: deviation,
    ageSeconds,
    timestamp: now,
  };
}
export function uniqueActivity<T extends { id: string }>(events: T[]) {
  return [...new Map(events.map((e) => [e.id, e])).values()];
}
export function toggle(items: string[], item: string) {
  return items.includes(item)
    ? items.filter((x) => x !== item)
    : [...items, item];
}
