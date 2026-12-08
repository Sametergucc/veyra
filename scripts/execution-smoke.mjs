import assert from "node:assert/strict";
import { VersionedTransaction } from "@solana/web3.js";

const base = process.env.VEYRA_SMOKE_URL || "http://localhost:3000";
const wallet = process.env.VEYRA_SMOKE_WALLET;
const market = process.env.VEYRA_SMOKE_MARKET;
if (!wallet || !market)
  throw new Error(
    "Set VEYRA_SMOKE_WALLET and VEYRA_SMOKE_MARKET to public devnet addresses for unsigned simulation.",
  );
const response = await fetch(
  base + "/api/trade?" + new URLSearchParams({ wallet, market }),
);
assert.equal(response.status, 200);
const position = await response.json();
const intents = [
  ["buy", "YES"],
  ["buy", "NO"],
];
for (const side of ["YES", "NO"])
  if (BigInt(position[side]) >= 100000n) intents.push(["sell", side]);
for (const [action, outcome] of intents) {
  const intent = {
    wallet,
    market,
    type: "prediction",
    mode: "devnet",
    amount: "0.1",
    action,
    outcome,
  };
  const result = await fetch(base + "/api/trade", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(intent),
  });
  const preview = await result.json();
  assert.equal(result.status, 200, preview.error);
  assert.equal(BigInt(preview.min), (BigInt(preview.out) * 99n) / 100n);
  assert.ok(preview.simulationSlot > 0 && preview.expires > Date.now());
  const tx = VersionedTransaction.deserialize(
    Buffer.from(preview.wire, "base64"),
  );
  assert.equal(tx.message.staticAccountKeys[0].toBase58(), wallet);
  assert.equal(tx.message.recentBlockhash, preview.blockhash);
  assert.ok(tx.signatures.every((sig) => sig.every((byte) => byte === 0)));
  console.log({
    wallet,
    market,
    action,
    outcome,
    slot: preview.simulationSlot,
    expected: preview.out,
    min: preview.min,
    fee: preview.fee,
  });
}
