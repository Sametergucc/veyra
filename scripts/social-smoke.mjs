import assert from "node:assert/strict";
const base = process.env.VEYRA_SMOKE_URL || "http://localhost:3000";
const wallets = [
  "E6fapf1EyLvYcDVUH1Fm94kDuxeBduf96VqY6AwwKZkg",
  "EjfFUTSG9RZJqdm6Q7zJTvy3sVBEUhbrTY89FzDFDvAm",
];
assert.equal((await fetch(base + "/api/social?wallet=invalid")).status, 400);
async function readWindow(wallet) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(base + "/api/social?wallet=" + wallet);
    if (response.ok) {
      const profile = await response.json();
      if (
        !profile.warnings.some(
          (w) =>
            w.includes("partially available") ||
            w.includes("transaction details") || w.includes("stale wallet"),
        )
      )
        return profile;
    } else if (response.status !== 503)
      throw Error("Wallet profile failed: " + response.status);
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 21000));
  }
  throw Error("RPC did not return a complete bounded wallet window.");
}
const discovery = await fetch(base + "/api/traders");
assert.equal(discovery.status, 200);
const { wallets: recent } = await discovery.json();
assert.ok(Array.isArray(recent));
console.log("Recent PREDICT traders", recent);
for (const wallet of wallets) {
  const p = await readWindow(wallet);
  assert.equal(p.wallet, wallet);
  assert.equal(typeof p.verified, "boolean");
  assert.equal(p.activity.length, new Set(p.activity.map((e) => e.id)).size);
  for (const e of p.activity) {
    assert.equal(e.wallet, wallet);
    assert.equal(e.network, "solana-devnet");
    assert.ok(e.signature && e.time <= e.observedAt);
    if (e.entry !== null)
      assert.equal(e.entry, Number(e.cash) / Number(e.tokens));
  }
  console.log(wallet, p.activity.length, "observed activities", p.warnings);
}
