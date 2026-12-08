import assert from "node:assert/strict";
import test from "node:test";
import { generateKeyPairSync, sign } from "node:crypto";
import { PublicKey } from "@solana/web3.js";
import { issue, prove, verified } from "../lib/server/ownership.ts";
import {
  assess,
  disadvantage,
  toggle,
  uniqueActivity,
  type CopyTradeIntent,
} from "../lib/social.ts";
import type { TradePreview } from "../lib/trading.ts";
const now = 10000000;
const source: CopyTradeIntent = {
  id: "sig-0",
  signature: "sig",
  action: "buy",
  wallet: "trader",
  market: "pool",
  time: now - 1000,
  entry: 0.5,
  outcome: "YES",
};
const preview = {
  intent: {
    amount: "0.07",
    market: "pool",
    wallet: "copier",
    action: "buy",
    outcome: "YES",
    mode: "devnet",
  },
  input: "70000",
  out: "140000",
  min: "138600",
  timestamp:now,
  expires: now + 1000,
  position: { usdc: "100000", sol: 100, winner: null },
  networkFee: 10,
  rent: 20,
} as TradePreview;
test("independent copy preserves the YES pool and fee-inclusive entry", () => {
  const report = assess(source, preview, now);
  assert.equal(report.level, "normal");
  assert.equal(report.current, 0.5);
  assert.equal(report.ageSeconds, 1);
  for (const mutation of [
    { outcome: "NO" },
    { action: "sell" },
    { mode: "paper" },
    { market: "other" },
  ]) {
    assert.equal(
      assess(
        source,
        {
          ...preview,
          intent: { ...preview.intent, ...mutation },
        } as TradePreview,
        now,
      ).level,
      "high",
    );
  }
});
test("stale, missing and unfavorable entries are disclosed", () => {
  assert.equal(
    assess({ ...source, time: now - 3601000 }, preview, now).level,
    "review",
  );
  assert.equal(
    assess({ ...source, entry: null }, preview, now).missing.length,
    1,
  );
  assert.equal(assess({ ...source, entry: 0.49 }, preview, now).level, "review");
  assert.equal(disadvantage(100, 110, "LONG"), 10);
  assert.equal(disadvantage(100, 90, "SHORT"), 10);
});
test("guard blocks expired previews, resolved markets, insufficient funds and invalid minimums", () => {
  for (const change of [
    { expires: now },
    { position: { ...preview.position, winner: "YES" } },
    { position: { ...preview.position, usdc: "69999" } },
    { position: { ...preview.position, sol: 29 } },
    { min: "139999" },
  ]) {
    assert.equal(
      assess(source, { ...preview, ...change } as TradePreview, now).level,
      "high",
    );
  }
});
test("follow, unfollow, and duplicate transaction observation", () => {
  assert.deepEqual(toggle(toggle([], "wallet"), "wallet"), []);
  assert.deepEqual(uniqueActivity([{ id: "a" }, { id: "a" }, { id: "b" }]), [
    { id: "a" },
    { id: "b" },
  ]);
});
test("ownership proof binds the message and consumes its nonce", () => {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const wallet = new PublicKey(
    publicKey.export({ format: "der", type: "spki" }).subarray(-32),
  ).toBase58();
  const c = issue(wallet, "http://localhost:3000");
  assert.match(c.message, /localhost:3000/);
  assert.equal(verified(wallet), false);
  const sig = sign(null, Buffer.from(c.message), privateKey).toString("base64");
  assert.equal(prove(wallet, c.id, sig), true);
  assert.equal(verified(wallet), true);
  assert.equal(prove(wallet, c.id, sig), false);
  const next = issue(wallet, "http://localhost:3000");
  assert.equal(prove(wallet, next.id, sig), false);
});
