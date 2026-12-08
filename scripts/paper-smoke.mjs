import assert from "node:assert/strict";
const base = process.env.VEYRA_SMOKE_URL || "http://localhost:3000";
const markets = await (await fetch(base + "/api/markets")).json();
const market = markets.markets[0].id;
for (const action of ["buy", "sell"]) {
  for (const outcome of ["YES", "NO"]) {
    const res = await fetch(
      base +
        "/api/paper?" +
        new URLSearchParams({ market, action, outcome, amount: "1" }),
    );
    const q = await res.json();
    assert.equal(res.status, 200, q.error);
    assert.equal(q.provenance.network, "solana-devnet");
    assert.ok(!("wire" in q));
    assert.equal(
      BigInt(q.minimumOutputRaw),
      (BigInt(q.outputRaw) * 99n) / 100n,
    );
    console.log(
      action,
      outcome,
      q.outputRaw,
      q.minimumOutputRaw,
      q.provenance.observedAt,
    );
  }
}
const marks = await (
  await fetch(base + "/api/paper/marks?markets=" + market)
).json();
assert.equal(marks.markets[0].id, market);
const perps = await (await fetch(base + "/api/perpetuals")).json();
assert.ok(perps.markets.some((m) => m.oraclePrice > 0));
console.log(
  "Wallet-free prediction quotes, active marks and Velocity oracle observations passed.",
);
