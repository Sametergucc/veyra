import type { Check } from "@/lib/domain";
import { devnet, rpcOverride, upstreamError } from "@/lib/server/rpc";
import { MarketUnavailable, predict, predictClient } from "@/lib/server/predict";
import { velocity, velocitySdk } from "@/lib/server/velocity";

async function check(run: () => Promise<Check>, label: string): Promise<Check> {
  try {
    return await run();
  } catch (error) {
    return { state: "error", detail: upstreamError(error, label) };
  }
}

const ready = (detail: string): Check => ({ state: "ready", detail });
const unavailable = (detail: string): Check => ({ state: "unavailable", detail });

export async function GET() {
  const [rpc, predictSdk, velocityCheck, prediction, perps] = await Promise.all([
    check(async () => { await devnet(); return ready("Verified Solana devnet genesis"); }, "RPC"),
    check(async () => {
      await predictClient();
      return ready("Read-only client initialized");
    }, "PREDICT SDK"),
    check(async () => {
      await velocitySdk();
      return ready("SDK loaded with devnet configuration");
    }, "Velocity SDK"),
    predict.discover().catch((error: unknown) => ({ error: upstreamError(error, "PREDICT discovery") })),
    velocity.discover().catch((error: unknown) => ({ error: upstreamError(error, "Velocity discovery") })),
  ]);
  const discovery = "error" in prediction ? { state: "error", detail: prediction.error }
    : prediction.markets.length ? ready(prediction.markets.length + " active markets") : unavailable("No active liquid markets");
  const market = "markets" in prediction ? prediction.markets[0] : undefined;
  const quote = market ? await check(async () => {
    try {
      await predict.quote(market.id, "YES", "1");
      return ready("Fresh 1 mUSDC YES quote verified");
    } catch (error) {
      if (error instanceof MarketUnavailable) return unavailable(error.message);
      throw error;
    }
  }, "Quote") : unavailable("No active market available for quote check");
  return Response.json({
    checks: { rpc, predictSdk, discovery, quote, velocitySdk: velocityCheck },
    network: rpc.state === "ready" ? "Solana devnet" : "Unverified",
    missingEnvironment: rpcOverride ? [] : ["SOLANA_DEVNET_RPC_URL (optional, using public devnet)"],
    velocity: perps,
  }, { headers: { "Cache-Control": "no-store" } });
}

