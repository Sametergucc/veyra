import { matchingCopyTerms } from "../lib/trading.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/server/ai.ts";
import { unitPrice, rank, defaults } from "../lib/risk-settings.ts";
import { assess, disadvantage } from "../lib/social.ts";
import {
  requestSchema,
  selectionSchema,
  type Evidence,
} from "../lib/intelligence.ts";
import type { TradePreview } from "../lib/trading.ts";
const e: Evidence = {
  title: "Validation fixture",
  summary: "Test snapshot",
  risks: ["Test risk"],
  events: [],
  missing: ["News unavailable"],
  observations: [],
  supporting: [],
  opposing: [],
  quality: "partial",
  network: "solana-devnet",
  source: "Unit test fixture",
  observedAt: new Date(0).toISOString(),
};
test("amounts use net cash movements without counting fees twice", () => {
  assert.equal(unitPrice("70000", "202326"), 70000 / 202326);
  assert.equal(unitPrice("33500", "100000"), 0.335);
  assert.equal(disadvantage(1, 0.9, "sell").toFixed(1), "10.0");
  for (const bad of ["0", "-1", "abc", "9007199254740992"])
    assert.equal(unitPrice(bad, "1"), null);
});
test("changing amount, maximum age or a copy limit invalidates a quote", () => {
  const source = {
    entry: 0.49,
    time: 1000,
    market: "m",
    wallet: "w",
    signature: "s",
    id: "i",
    outcome: "YES",
    action: "buy",
  } as const;
  const p = {
    intent: {
      market: "m",
      amount: "1",
      action: "buy",
      outcome: "YES",
      mode: "devnet",
    },
    position: { usdc: "1000001", sol: 1 },
    input: "1000000",
    out: "2000000",
    min: "1980000",
    timestamp: 1000,
    expires: 16000,
    networkFee: 0,
    rent: 0,
  } as TradePreview;
  assert.ok(matchingCopyTerms(p, p));
  assert.equal(matchingCopyTerms(p, { ...p, min: "1" }), false);
  assert.equal(
    assess(source, p, 2000).classification,
    "Moderate observed risk",
  );
  for (const change of [
    { age: 0 },
    { amount: 0.5 },
    { slippage: 0.9 },
    { disadvantage: 1 },
  ])
    assert.equal(
      assess(source, p, 2000, { ...defaults, ...change }).classification,
      "Blocked",
    );
  assert.equal(
    assess(source, { ...p, intent: { ...p.intent, amount: "2" } }, 2000)
      .classification,
    "Blocked",
  );
  for (const entry of [0, NaN, null])
    assert.equal(
      assess({ ...source, entry }, p, 2000).classification,
      "Insufficient information",
    );
});
test("personalization rewards explicit preferences and explains them", () => {
  const a = rank(true, false, false, 0, 86400000),
    b = rank(false, false, true, 86400000, 86400000);
  assert.ok(a.score > b.score);
  assert.ok(a.reasons.includes("You follow this wallet."));
});
test("assistant validates contexts, questions and response indices", () => {
  assert.equal(
    requestSchema.safeParse({ evidence: e, question: "?" }).success,
    true,
  );
  assert.equal(
    requestSchema.safeParse({ evidence: e, question: "x".repeat(401) }).success,
    false,
  );
  assert.equal(selectionSchema.safeParse({ indices: [-1] }).success, false);
});
test("unconfigured and failed model paths retain sourced evidence", async () => {
  assert.match((await analyze(e, "missing", "")).answer, /News unavailable/);
  for (const [q, transport] of [
    ["risk", async () => new Response("", { status: 503 })],
    [
      "missing information",
      async () =>
        Response.json({
          choices: [{ message: { content: '{"indices":[999]}' } }],
        }),
    ],
  ] as const) {
    assert.match(
      (await analyze(e, q, "test", transport)).mode,
      /provider unavailable/,
    );
  }
});
