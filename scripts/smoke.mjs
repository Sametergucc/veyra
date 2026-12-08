import assert from "node:assert/strict";

const base = process.env.VEYRA_SMOKE_URL || "http://localhost:3000";

async function fetchJson(path) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(45_000) });
  return { response, body: await response.json() };
}

async function main() {
  for (const [path, heading] of [
    ["/", "İşlemi keşfet."], ["/dashboard", "Dashboard"], ["/discover", "Keşfet"], ["/markets", "Piyasalar"], ["/social", "Sosyal"],
    ["/portfolio", "Portföyüm"], ["/assistant", "Araştırma asistanı"], ["/settings", "Ayarlar"],
  ]) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    assert.ok((await response.text()).includes("<h1>" + heading), path);
    console.log(response.status, path, heading);
  }

  const invalid = await fetchJson("/api/quote?outcome=MAYBE");
  assert.equal(invalid.response.status, 400);
  const { response, body } = await fetchJson("/api/markets");
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.provenance.network, "solana-devnet");
  console.log("PREDICT active markets:", body.markets.length, body.provenance);
  if (body.markets.length) {
    const market = body.markets.find(candidate => Date.parse(candidate.expiry) > Date.now() + 30_000) ?? body.markets[0];
    for (const outcome of ["YES", "NO"]) {
      const query = new URLSearchParams({ market: market.id, outcome, amount: "1" });
      const quote = await fetchJson("/api/quote?" + query);
      assert.equal(quote.response.status, 200, JSON.stringify(quote.body));
      assert.equal(quote.body.marketId, market.id);
      assert.equal(quote.body.outcome, outcome);
      assert.equal(quote.body.inputRaw, "1000000");
      assert.equal(quote.body.feeRaw, "20000");
      assert.equal(quote.body.provenance.network, "solana-devnet");
      assert.equal(BigInt(quote.body.minimumOutputRaw), BigInt(quote.body.outputRaw) * 99n / 100n);
      assert.ok(BigInt(quote.body.minimumOutputRaw) > 0n);
      console.log("PREDICT quote:", JSON.stringify(quote.body));
    }
  } else {
    console.log("No active markets. Live quote unverified.");
  }

  const status = await fetchJson("/api/status");
  assert.equal(status.response.status, 200);
  assert.equal(status.body.checks.predictSdk.state, "ready", JSON.stringify(status.body.checks));
  assert.equal(status.body.checks.velocitySdk.state, "ready", JSON.stringify(status.body.checks));
  console.log("Integration checks:", JSON.stringify(status.body.checks));
  console.log("Velocity:", "error" in status.body.velocity ? status.body.velocity.error : status.body.velocity.markets.length + " on-chain markets");
}

main().catch(error => { console.error(error); process.exitCode = 1; });


