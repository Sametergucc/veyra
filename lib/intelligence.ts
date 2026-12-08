import { z } from "zod";
import type { Market, TradeQuote } from "./domain";
import type {
  PredictionActivity,
  TraderProfile,
  RiskAssessment,
} from "./social";
const line = z.string().min(1).max(650);
export const evidenceSchema = z
  .object({
    title: line,
    summary: line,
    supporting: z.array(line).max(8),
    opposing: z.array(line).max(8),
    risks: z.array(line).max(16),
    events: z.array(line).max(8),
    observations: z.array(line).max(20),
    missing: z.array(line).max(12),
    source: line,
    observedAt: z.string().datetime(),
    network: z.enum(["solana-devnet","paper"]),
    quality: z.enum(["partial", "stale"]),
  })
  .strict();
export type Evidence = z.infer<typeof evidenceSchema>;
export function marketEvidence(m: Market, quote?: TradeQuote): Evidence {
  const p = m.provenance;
  const common = {
    title: m.title,
    observedAt: p.observedAt,
    source: p.source + " · " + m.id,
    network: "solana-devnet" as const,
    quality:
      p.staleAt && Date.parse(p.staleAt) < Date.now()
        ? ("stale" as const)
        : ("partial" as const),
  };
  if (m.type === "prediction")
    return {
      ...common,
      summary: m.title + " trades YES and NO outcomes on PREDICT.",
      supporting: [
        "YES pays on affirmative resolution. The observed marginal YES price is " +
          m.yesPrice.toFixed(4) +
          " mUSDC.",
      ],
      opposing: [
        "NO pays on negative resolution. The observed marginal NO price is " +
          m.noPrice.toFixed(4) +
          " mUSDC.",
      ],
      risks: [
        "Marginal prices reflect the pool. Fees and trade size change the executable price.",
        "The winning outcome depends on resolution.",
      ],
      events: ["Market expiry " + m.expiry],
      observations: [
        ...(quote?.marketId === m.id
          ? [
              "Quote observed " +
                quote.provenance.observedAt +
                " · input " +
                quote.inputRaw +
                " mUSDC raw · expected " +
                quote.outputRaw +
                " " +
                quote.outcome +
                " raw · fee " +
                quote.feeRaw +
                " raw",
            ]
          : []),
        "Status " + m.status + " · " + m.resolution,
        "Reserves (six-decimal raw units) YES " +
          m.liquidity.yesReserveRaw +
          " / NO " +
          m.liquidity.noReserveRaw,
      ],
      missing: [
        "Independent evidence for either outcome, detailed resolution criteria and external news unavailable.",
      ],
    };
  return {
    ...common,
    summary: m.title + " is a read-only Velocity perpetual market.",
    supporting: [],
    opposing: [],
    events: [],
    observations: [
      "Oracle " + m.oraclePrice + " dUSDT · last fill " + m.lastFill + " dUSDT",
      "Funding " +
        m.fundingQuotePerBase +
        " dUSDT per base unit at " +
        new Date(m.fundingTime * 1000).toISOString(),
    ],
    risks: [
      "Oracle and last fill can differ. Funding changes the cost of an open position.",
    ],
    missing: [
      "Executable depth, liquidation levels, directional evidence and external news unavailable.",
    ],
  };
}
export function activityEvidence(a: PredictionActivity): Evidence {
  return {
    title: a.action + " " + a.outcome + " on " + a.market,
    summary: "Confirmed " + a.protocol + " " + a.action + " by " + a.wallet,
    source: a.source + " · " + a.signature,
    observedAt: new Date(a.observedAt).toISOString(),
    network: a.network,
    quality: "partial",
    risks: ["Current holdings and execution terms can change after this fill."],
    observations: [
      "Filled outcome units (raw) " +
        (a.tokens ?? "unavailable") +
        " · cash units (raw) " +
        (a.cash ?? "unavailable"),
      "Fee-inclusive acquisition price " + (a.entry ?? "unavailable"),
      "Transaction time " + new Date(a.time).toISOString(),
    ],
    events: [],
    opposing: [],
    supporting: [],
    missing: ["Complete trade history and external news unavailable."],
  };
}
export function traderEvidence(p: TraderProfile): Evidence {
  return {
    title: p.wallet,
    summary:
      p.performance.observedTrades +
      " trades observed within eight recent wallet signatures.",
    observations: p.activity
      .slice(0, 8)
      .map(
        (e) =>
          e.action + " " + e.outcome + " · " + e.market + " · " + e.signature,
      ),
    source: "Confirmed Solana RPC · " + p.wallet,
    observedAt: new Date(p.observedAt).toISOString(),
    network: "solana-devnet",
    quality: "partial",
    risks: p.warnings,
    supporting: [],
    opposing: [],
    events: [],
    missing: ["Lifetime history, performance and external news unavailable."],
  };
}
export function riskEvidence(r: RiskAssessment): Evidence {
  return {
    title: "CopyGuard assessment",
    summary: r.classification ?? r.level,
    source: r.sources?.join(" · ") || "Saved CopyGuard assessment",
    observedAt: new Date(r.timestamp).toISOString(),
    network: "solana-devnet",
    quality: "partial",
    supporting: r.passed ?? [],
    opposing: [],
    events: [],
    risks: [...r.blocking, ...r.warnings],
    observations: [
      "Fee-inclusive original entry " +
        (r.original ?? "unavailable") +
        " · executable entry " +
        r.current,
      "Entry difference " + (r.disadvantage ?? "unavailable") + "%",
      ...(r.inputs
        ? [
            "Expected " +
              r.inputs.output +
              " raw outcome units, protected minimum " +
              r.inputs.minimum +
              "; fee included in input " +
              r.inputs.fee +
              " raw mUSDC. Estimated price impact " +
              (r.inputs.impactPercent ?? "unavailable") +
              "%.",
          ]
        : []),
      "A different size, pool reserves and elapsed time can change the fill.",
    ],
    missing: [
      ...r.missing,
      "Lifetime trader history and independent event evidence unavailable.",
    ],
  };
}
export const requestSchema = z
  .object({
    evidence: evidenceSchema,
    question: z.string().trim().min(1).max(400),
  })
  .strict();
export const selectionSchema = z
  .object({ indices: z.array(z.number().int().nonnegative()).min(1).max(5) })
  .strict();
export function facts(e: Evidence) {
  return [
    e.summary,
    ...e.risks,
    ...e.missing,
    ...e.observations,
    ...e.supporting,
    ...e.opposing,
    ...e.events,
  ];
}
export function fallback(e: Evidence, q: string) {
  const relevant = /missing|unknown|unavailable/i.test(q)
    ? e.missing
    : /risk|block/i.test(q)
      ? [...e.risks, ...e.missing]
      : /funding|liquidity|reserve|entry|exposure|portfolio/i.test(q)
        ? e.observations
        : /support|oppos|outcome/i.test(q)
          ? [...e.supporting, ...e.opposing, ...e.missing]
          : [e.summary, ...e.observations, ...e.risks];
  return (
    relevant.slice(0, 5).join(" ") ||
    "This snapshot contains no evidence for that question."
  );
}
