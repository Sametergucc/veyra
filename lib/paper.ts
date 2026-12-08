import { parseAmount } from "./amount.ts";
import { disadvantage } from "./social.ts";
import {
  quoteAgeExceeded,
  positiveBudgetExceeded,
  acceptableSlippage,
  type Limits,
} from "./risk-settings.ts";
import type { Market, Outcome, Provenance } from "./domain";

const scale = 1_000_000;
const funding = 1000 * scale;
export const perpFeeBps = 10;
export const paperLeverageMax = 5;
export type PaperBalance = {
  cash: number;
  reserved: number;
  realized: number;
  fees: number;
};
type PositionBase = {
  id: string;
  market: string;
  title: string;
  openedAt: number;
  quantity: number;
};
export type PaperPredictionPosition = PositionBase & {
  type: "prediction";
  direction: Outcome;
  basis: number;
};
export type PaperPerpetualPosition = PositionBase & {
  type: "perpetual";
  direction: "LONG" | "SHORT";
  entry: number;
  notional: number;
  collateral: number;
  leverage: number;
};
export type PaperPosition = PaperPredictionPosition | PaperPerpetualPosition;
export type PaperCopy = {
  wallet: string;
  sourceId: string;
  entry: number | null;
  direction: Outcome | "LONG" | "SHORT";
};
export type PaperTradeIntent = {
  mode: "PAPER";
  market: string;
  type: Market["type"];
  action: "buy" | "sell" | "settle" | "open" | "close";
  direction: PaperPosition["direction"];
  amount: string;
  leverage?: number;
  position?: string;
  copy?: PaperCopy;
};
export type PaperTradeQuote = {
  id: string;
  intent: PaperTradeIntent;
  title: string;
  input: number;
  output: number;
  minimum: number;
  fee: number;
  price: number;
  slippageBps: number;
  observedAt: number;
  expires: number;
  provenance: Provenance;
  assumptions: string;
  winner?: Outcome;
};
export type PaperPortfolioSnapshot = {
  time: number;
  equity: number | null;
  balance: PaperBalance;
};
export type PaperLedgerEntry = PaperBalance & { id: string; time: number };
export type PaperTradeReceipt = {
  mode: "PAPER";
  id: string;
  time: number;
  quote: PaperTradeQuote;
  quantity: number;
  collateral: number;
  realized: number;
  balance: PaperBalance;
  closed: boolean;
  forced: boolean;
  risk?: ReturnType<typeof paperChecks>;
};
export type PaperTradeHistory = PaperTradeReceipt[];
export type PaperAccount = {
  version: 1;
  generation: string;
  balance: PaperBalance;
  positions: PaperPosition[];
  ledger: PaperLedgerEntry[];
  history: PaperTradeHistory;
  snapshots: PaperPortfolioSnapshot[];
};
export type PaperExecutionResult = {
  account: PaperAccount;
  receipt: PaperTradeReceipt;
};

export function initialPaper(time: number, generation: string): PaperAccount {
  const balance = { cash: funding, reserved: 0, realized: 0, fees: 0 };
  return {
    version: 1,
    generation,
    balance,
    positions: [],
    history: [],
    ledger: [{ id: "initial", time, ...balance }],
    snapshots: [{ time, balance, equity: funding }],
  };
}
function integer(value: number) {
  if (!Number.isSafeInteger(value))
    throw Error("Value exceeds simulation precision.");
  return value;
}
function multiply(a: number, b: number, divisor: number) {
  return integer(Number((BigInt(a) * BigInt(b)) / BigInt(divisor)));
}
export function perpPnl(position: PaperPerpetualPosition, mark: number) {
  const difference =
    position.direction === "LONG"
      ? mark - position.entry
      : position.entry - mark;
  return multiply(position.quantity, difference, scale);
}
function closeAmounts(position: PaperPerpetualPosition, mark: number) {
  const gross = perpPnl(position, mark);
  const available = integer(Math.max(0, position.collateral + gross));
  const fee = Math.min(
    available,
    multiply(multiply(position.quantity, mark, scale), perpFeeBps, 10000),
  );
  return {
    fee,
    payout: available - fee,
    forced: position.collateral + gross <= 0,
  };
}
export function valuation(
  position: PaperPosition,
  market?: Market,
  now = Date.now(),
) {
  if (
    !market ||
    market.id !== position.market ||
    market.type !== position.type ||
    market.provenance.freshness !== "live" ||
    Date.parse(market.provenance.staleAt ?? "") <= now
  )
    return null;
  if (position.type === "perpetual" && market.type === "perpetual") {
    const mark = Math.round(market.oraclePrice * scale);
    if (!Number.isSafeInteger(mark) || mark <= 0) return null;
    const close = closeAmounts(position, mark);
    return {
      value: close.payout,
      pnl: close.payout - position.collateral,
      price: mark / scale,
      forced: close.forced,
    };
  }
  if (position.type === "prediction" && market.type === "prediction") {
    const price =
      position.direction === "YES" ? market.yesPrice : market.noPrice;
    if (!Number.isFinite(price) || price < 0 || price > 1) return null;
    const value = multiply(position.quantity, Math.round(price * scale), scale);
    return { value, pnl: value - position.basis, price, forced: false };
  }
  return null;
}
export function paperEquity(
  account: PaperAccount,
  markets: Market[],
  now = Date.now(),
) {
  const values = account.positions.map((p) =>
    valuation(
      p,
      markets.find((m) => m.id === p.market),
      now,
    ),
  );
  if (values.some((value) => value === null)) return null;
  return {
    value: values.reduce((n, v) => n + v!.value, 0),
    pnl: values.reduce((n, v) => n + v!.pnl, 0),
    equity: account.balance.cash + values.reduce((n, v) => n + v!.value, 0),
  };
}
export function paperChecks(
  a: PaperAccount,
  q: PaperTradeQuote,
  limits: Limits,
  now: number,
) {
  const i = q.intent,
    p = a.positions.find((p) => p.id === i.position);
  const blocking: string[] = [],
    warnings: string[] = [];
  const buy = i.action === "buy",
    open = i.action === "open",
    sell = i.action === "sell",
    close = i.action === "close",
    settle = i.action === "settle";
  if (
    i.mode !== "PAPER" ||
    !i.market ||
    (i.type === "prediction" ? !(buy || sell || settle) : !(open || close))
  )
    blocking.push("Invalid paper market or action.");
  if (
    q.provenance.network !== "solana-devnet" ||
    q.provenance.freshness !== "live" ||
    ![q.observedAt, q.expires].every(Number.isFinite) ||
    now >= q.expires ||
    quoteAgeExceeded(q.observedAt, now, limits.age)
  )
    blocking.push("Quote expired or market data unavailable.");
  if (
    ![q.input, q.output, q.fee, q.minimum, q.slippageBps].every(
      (x) => Number.isSafeInteger(x) && x >= 0,
    ) ||
    q.input <= 0 ||
    q.minimum > q.output ||
    !Number.isFinite(q.price) ||
    q.price < 0 ||
    (!settle && q.price === 0)
  )
    blocking.push("Invalid amount or quote.");
  if (
    (i.type === "prediction" &&
      i.direction !== "YES" &&
      i.direction !== "NO") ||
    (i.type === "perpetual" &&
      i.direction !== "LONG" &&
      i.direction !== "SHORT")
  )
    blocking.push("Invalid market direction.");
  if (buy || open || sell) {
    try {
      if (parseAmount(i.amount) !== q.input)
        blocking.push("Amount changed. Preview again.");
    } catch {
      blocking.push("Invalid amount.");
    }
  }
  if ((buy || open) && positiveBudgetExceeded(q.input, limits.amount))
    blocking.push("Trade amount exceeds your limit.");
  if ((buy || open) && q.input + (open ? q.fee : 0) > a.balance.cash)
    blocking.push("Insufficient virtual USDC.");
  if (
    open &&
    (!Number.isInteger(i.leverage) ||
      i.leverage! < 1 ||
      i.leverage! > paperLeverageMax ||
      q.output <= 0)
  )
    blocking.push("Leverage must be a whole number from 1x to 5x.");
  if (
    (sell || settle || close) &&
    (!p ||
      p.market !== i.market ||
      p.type !== i.type ||
      p.direction !== i.direction ||
      q.input > p.quantity ||
      (!sell && q.input !== p.quantity))
  )
    blocking.push("Position or available quantity changed.");
  if (
    settle &&
    (!q.winner ||
      q.fee !== 0 ||
      q.output !== (q.winner === i.direction ? q.input : 0))
  )
    blocking.push("Verified payout unavailable.");
  if (
    (buy || sell) &&
    (!Number.isSafeInteger(q.output) ||
      q.minimum <= 0 ||
      q.minimum !== multiply(q.output, 99, 100))
  )
    blocking.push("Protected minimum is invalid.");
  if (!acceptableSlippage(q.slippageBps, limits.slippage))
    blocking.push("Quote exceeds your slippage limit.");
  if (a.history.some((r) => r.id === q.id))
    blocking.push("This preview was already executed.");
  const entry = i.copy?.entry;
  if (i.copy) {
    if (i.copy.direction !== i.direction || !(buy || open))
      blocking.push("Copy direction differs from the source.");
    if (!entry || !Number.isFinite(entry) || entry <= 0)
      warnings.push("Original entry unavailable.");
    else {
      const delta = disadvantage(
        entry,
        q.price,
        i.direction === "SHORT" ? "SHORT" : "buy",
      );
      if (delta > limits.disadvantage)
        blocking.push("Entry disadvantage exceeds your limit.");
      else if (delta > 0)
        warnings.push(
          "The simulated entry is less favorable than the source fill.",
        );
    }
  }
  return {
    blocking,
    warnings,
    classification: blocking.length
      ? "Blocked"
      : warnings.length
        ? "Review"
        : "Checks passed",
  };
}
export function executePaper(
  a: PaperAccount,
  q: PaperTradeQuote,
  limits: Limits,
  now: number,
  markets: Market[] = [],
): PaperExecutionResult {
  const risk = paperChecks(a, q, limits, now);
  const { blocking } = risk;
  if (blocking.length) throw Error(blocking.join(" "));
  const i = q.intent;
  let positions = a.positions.slice(),
    delta: PaperBalance = { cash: 0, reserved: 0, realized: 0, fees: q.fee };
  const old = positions.find((p) => p.id === i.position);
  let quantity = q.input,
    collateral = 0,
    closed = false,
    forced = false;
  if (i.action === "open") {
    const notional = integer(q.input * i.leverage!);
    const entry = Math.round(q.price * scale);
    quantity = multiply(notional, scale, entry);
    collateral = q.input;
    if (
      quantity !== q.output ||
      q.fee !== multiply(notional, perpFeeBps, 10000)
    )
      throw Error("Perpetual quote terms changed.");
    delta = {
      cash: -collateral - q.fee,
      reserved: collateral,
      realized: -q.fee,
      fees: q.fee,
    };
    positions.push({
      id: q.id,
      market: i.market,
      type: "perpetual",
      direction: i.direction as "LONG" | "SHORT",
      title: q.title,
      openedAt: now,
      quantity,
      entry,
      notional,
      collateral,
      leverage: i.leverage!,
    });
  } else if (old?.type === "perpetual" && i.action === "close") {
    const close = closeAmounts(old, Math.round(q.price * scale));
    collateral = old.collateral;
    if (close.fee !== q.fee || close.payout !== q.output)
      throw Error("Close terms changed.");
    delta = {
      cash: close.payout,
      reserved: -collateral,
      realized: close.payout - collateral,
      fees: close.fee,
    };
    positions = positions.filter((p) => p.id !== old.id);
    closed = true;
    forced = close.forced;
  } else if (i.action === "buy") {
    quantity = q.output;
    delta.cash = -q.input;
    const existing = positions.find(
      (p): p is PaperPredictionPosition =>
        p.type === "prediction" &&
        p.market === i.market &&
        p.direction === i.direction,
    );
    if (existing)
      positions = positions.map((p) =>
        p.id === existing.id
          ? {
              ...existing,
              basis: integer(existing.basis + q.input),
              quantity: integer(existing.quantity + quantity),
            }
          : p,
      );
    else
      positions.push({
        id: q.id,
        market: i.market,
        title: q.title,
        type: "prediction",
        direction: i.direction as Outcome,
        basis: q.input,
        quantity,
        openedAt: now,
      });
  } else if (old?.type === "prediction") {
    const basis = multiply(old.basis, q.input, old.quantity);
    delta.cash = q.output;
    delta.realized = q.output - basis;
    closed = q.input === old.quantity;
    positions = closed
      ? positions.filter((p) => p.id !== old.id)
      : positions.map((p) =>
          p.id === old.id
            ? {
                ...old,
                basis: old.basis - basis,
                quantity: old.quantity - q.input,
              }
            : p,
        );
  } else throw Error("Position unavailable.");
  const balance = {
    cash: integer(a.balance.cash + delta.cash),
    reserved: integer(a.balance.reserved + delta.reserved),
    realized: integer(a.balance.realized + delta.realized),
    fees: integer(a.balance.fees + delta.fees),
  };
  const ledger = [...a.ledger, { id: q.id, time: now, ...delta }];
  const basis = positions.reduce(
    (n, p) => n + (p.type === "prediction" ? p.basis : 0),
    0,
  );
  if (
    balance.cash < 0 ||
    balance.reserved !==
      positions.reduce(
        (n, p) => n + (p.type === "perpetual" ? p.collateral : 0),
        0,
      ) ||
    balance.cash + balance.reserved + basis !== funding + balance.realized ||
    Object.keys(balance).some(
      (k) =>
        ledger.reduce((n, l) => n + l[k as keyof PaperBalance], 0) !==
        balance[k as keyof PaperBalance],
    )
  )
    throw Error("Paper ledger did not reconcile.");
  const receipt = {
    mode: "PAPER" as const,
    id: q.id,
    time: now,
    quote: q,
    risk,
    quantity,
    collateral,
    realized: delta.realized,
    balance,
    closed,
    forced,
  };
  const account = {
    ...a,
    balance,
    ledger,
    positions,
    history: [...a.history, receipt],
  };
  return {
    receipt,
    account: {
      ...account,
      snapshots: [
        ...a.snapshots,
        {
          time: now,
          balance,
          equity: paperEquity(account, markets, now)?.equity ?? null,
        },
      ],
    },
  };
}
export function quotePerp(
  i: PaperTradeIntent,
  m: Extract<Market, { type: "perpetual" }>,
  position: PaperPosition | undefined,
  id: string,
): PaperTradeQuote {
  const entry = Math.round(m.oraclePrice * scale);
  if (
    m.status.toLowerCase() !== "active" ||
    !Number.isSafeInteger(entry) ||
    entry <= 0
  )
    throw Error("Velocity oracle snapshot unavailable for simulation.");
  const close =
    i.action === "close" && position?.type === "perpetual"
      ? closeAmounts(position, entry)
      : null;
  const input = close ? position!.quantity : parseAmount(i.amount),
    notional = integer(input * (i.leverage ?? 1));
  const fee = close ? close.fee : multiply(notional, perpFeeBps, 10000);
  const output = close ? close.payout : multiply(notional, scale, entry);
  return {
    id,
    intent: i,
    title: m.title,
    input,
    output,
    minimum: output,
    fee,
    price: entry / scale,
    slippageBps: 0,
    observedAt: Date.parse(m.provenance.observedAt),
    expires: Date.parse(m.provenance.staleAt ?? ""),
    provenance: m.provenance,
    assumptions:
      "Oracle snapshot fill. Estimated fee 0.10% per side. Funding and market impact excluded. Losses capped at reserved margin.",
  };
}
