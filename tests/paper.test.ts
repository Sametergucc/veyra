import assert from "node:assert/strict";
import test from "node:test";
import {
  initialPaper,
  executePaper,
  quotePerp,
  perpPnl,
  paperEquity,
  paperChecks,
} from "../lib/paper.ts";
import { defaults } from "../lib/risk-settings.ts";
import { comparable } from "../lib/market-match.ts";
import type { PaperTradeQuote, PaperTradeIntent } from "../lib/paper.ts";
import type {
  PerpetualMarket,
  PredictionMarket,
  Provenance,
} from "../lib/domain.ts";
const now = 10000,
  unit = 1000000;
const provenance: Provenance = {
  network: "solana-devnet",
  source: "Unit fixture",
  freshness: "live",
  observedAt: new Date(now).toISOString(),
  staleAt: new Date(now + 15000).toISOString(),
};
const m: PerpetualMarket = {
  id: "perp",
  type: "perpetual",
  title: "Fixture perp",
  status: "Active",
  lastFill: 100,
  oraclePrice: 100,
  fundingQuotePerBase: 0,
  fundingTime: 0,
  provenance,
};
const pred: PredictionMarket = {
  id: "pm",
  type: "prediction",
  title: "Fixture prediction",
  yesPrice: 0.6,
  noPrice: 0.4,
  expiry: new Date(now + 999999).toISOString(),
  resolution: "unresolved",
  status: "active",
  liquidity: { yesReserveRaw: "1", noReserveRaw: "1" },
  provenance,
};
const start = () => initialPaper(now, "fixture");
function purchase(id: string, input = 10, output = 20): PaperTradeQuote {
  return {
    id,
    intent: {
      mode: "PAPER",
      market: "pm",
      type: "prediction",
      action: "buy",
      direction: "YES",
      amount: String(input),
    },
    input: input * unit,
    output: output * unit,
    minimum: output * 990000,
    fee: input * 20000,
    price: input / output,
    slippageBps: 100,
    observedAt: now,
    expires: now + 15000,
    title: pred.title,
    provenance,
    assumptions: "Fixture",
  };
}
test("initial funding and persistence roundtrip", () => {
  const a = start();
  assert.equal(a.balance.cash, 1000 * unit);
  assert.equal(a.balance.reserved, 0);
  assert.equal(a.ledger.length, 1);
  const filled = executePaper(a, purchase("a"), defaults, now, [pred]).account;
  assert.deepEqual(JSON.parse(JSON.stringify(filled)), filled);
  assert.deepEqual(filled.snapshots.at(-1)?.equity, 1002 * unit);
});
for (const direction of ["LONG", "SHORT"] as const)
  test(direction + " PnL, leverage, fees, collateral and close", () => {
    const intent: PaperTradeIntent = {
      mode: "PAPER",
      market: m.id,
      type: "perpetual",
      action: "open",
      direction,
      amount: "100",
      leverage: 3,
    };
    const open = quotePerp(intent, m, undefined, "open");
    const a = executePaper(start(), open, defaults, now, [m]).account,
      p = a.positions[0];
    assert.ok(p.type === "perpetual");
    assert.equal(p.notional, 300 * unit);
    assert.equal(p.quantity, 3 * unit);
    assert.equal(a.balance.reserved, 100 * unit);
    assert.equal(a.balance.cash, 899700000);
    const mark = direction === "LONG" ? 110 : 90;
    assert.equal(perpPnl(p, mark * unit), 30 * unit);
    assert.equal(
      paperEquity(a, [{ ...m, oraclePrice: mark }], now)?.pnl,
      30 * unit - mark * 3000,
    );
    const close = quotePerp(
      { ...intent, action: "close", position: p.id },
      { ...m, oraclePrice: mark },
      p,
      "close",
    );
    const result = executePaper(a, close, defaults, now);
    assert.equal(result.account.balance.reserved, 0);
    assert.equal(
      result.account.balance.realized,
      30 * unit - 300000 - mark * 3000,
    );
    assert.equal(
      result.account.balance.cash,
      1000 * unit + result.account.balance.realized,
    );
    assert.equal(result.account.balance.fees, 300000 + mark * 3000);
    assert.equal(result.receipt.closed, true);
  });
test("margin exhaustion caps payout at zero and preserves cash", () => {
  const i: PaperTradeIntent = {
    mode: "PAPER",
    market: m.id,
    type: "perpetual",
    action: "open",
    direction: "LONG",
    amount: "100",
    leverage: 5,
  };
  const a = executePaper(
      start(),
      quotePerp(i, m, undefined, "open"),
      defaults,
      now,
    ).account,
    p = a.positions[0];
  const q = quotePerp(
    { ...i, action: "close", position: p.id },
    { ...m, oraclePrice: 50 },
    p,
    "close",
  );
  const r = executePaper(a, q, defaults, now);
  assert.equal(r.receipt.forced, true);
  assert.equal(r.account.balance.cash, a.balance.cash);
  assert.equal(r.account.balance.reserved, 0);
});
test("weighted cost, partial sale and verified settlement reconcile", () => {
  const a = executePaper(start(), purchase("a"), defaults, now).account;
  const b = executePaper(a, purchase("b", 20, 20), defaults, now).account,
    p = b.positions[0];
  assert.ok(p.type === "prediction");
  assert.equal(p.basis / p.quantity, 0.75);
  const sale = {
    ...purchase("sale", 10, 8),
    intent: {
      ...purchase("sale").intent,
      amount: "10",
      action: "sell" as const,
      position: p.id,
    },
  };
  const after = executePaper(b, sale, defaults, now).account,
    left = after.positions[0];
  assert.ok(left.type === "prediction");
  assert.equal(left.quantity, 30 * unit);
  assert.equal(left.basis, 22500000);
  assert.equal(after.balance.realized, 500000);
  const final = executePaper(
    after,
    {
      ...sale,
      id: "settlement",
      intent: { ...sale.intent, action: "settle" },
      winner: "YES",
      input: left.quantity,
      output: left.quantity,
      fee: 0,
      price: 1,
      minimum: 0,
      slippageBps: 0,
    },
    defaults,
    now,
  ).account;
  assert.equal(final.balance.cash, 1008 * unit);
  assert.equal(final.balance.realized, 8 * unit);
  assert.equal(final.positions.length, 0);
});
test("blocks stale, invalid, duplicate, unfunded, oversold and excessive leverage", () => {
  const a = start(),
    q = purchase("a");
  for (const bad of [
    { ...q, expires: now },
    { ...q, input: -1 },
    { ...q, price: Infinity },
    purchase("big", 1001, 1500),
  ])
    assert.throws(() =>
      executePaper(a, bad, { ...defaults, amount: 2000 }, now),
    );
  const b = executePaper(a, q, defaults, now).account;
  assert.throws(() => executePaper(b, q, defaults, now), /already executed/);
  assert.ok(
    paperChecks(
      b,
      {
        ...q,
        id: "sell",
        intent: { ...q.intent, action: "sell", amount: "21", position: "a" },
        input: 21 * unit,
      },
      defaults,
      now,
    ).blocking.some((s) => s.includes("quantity")),
  );
  const i: PaperTradeIntent = {
    mode: "PAPER",
    market: m.id,
    type: "perpetual",
    action: "open",
    direction: "LONG",
    amount: "10",
    leverage: 6,
  };
  assert.throws(
    () => executePaper(a, quotePerp(i, m, undefined, "invalid"), defaults, now),
    /Leverage/,
  );
});
test("paper copy retains its source and uses independent amount and CopyGuard limits", () => {
  const q = purchase("copy");
  q.intent.copy = {
    wallet: "source",
    sourceId: "confirmed-source",
    entry: 0.4,
    direction: "YES",
  };
  assert.throws(() => executePaper(start(), q, defaults, now), /disadvantage/);
  const result = executePaper(
    start(),
    q,
    { ...defaults, disadvantage: 30 },
    now,
  );
  assert.equal(result.receipt.quote.intent.copy?.sourceId, "confirmed-source");
  assert.equal(result.receipt.quote.input, 10 * unit);
});
test("comparison requires equivalent instrument definitions", () => {
  const p = {
    type: "prediction",
    eventId: "one",
    rulesId: "canonical",
    expiry: "date",
    outcomes: "YES/NO",
  } as const;
  const v = {
    type: "perpetual",
    underlying: "SOL",
    settlement: "USDC",
    contractSize: "1",
  } as const;
  assert.equal(comparable(p, p), true);
  assert.equal(comparable(v, v), true);
  assert.equal(comparable(p, v), false);
  assert.equal(comparable(p, { ...p, rulesId: "different" }), false);
  assert.equal(comparable(null, p), false);
});
