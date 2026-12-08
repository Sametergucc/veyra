import { PublicKey } from "@solana/web3.js";
import type { PerpMarketAccount } from "@velocity-exchange/sdk";
import type { MarketAdapter, PerpetualMarket } from "@/lib/domain";
import { devnet, provenance } from "./rpc";

type RawPerpMarket = Pick<PerpMarketAccount,"name"|"status"> & {
  market_stats: { historical_oracle_data: { last_oracle_price: PerpMarketAccount["lastFillPrice"] } };
  last_fill_price: PerpMarketAccount["lastFillPrice"];
  last_funding_rate: PerpMarketAccount["lastFundingRate"];
  last_funding_rate_ts: PerpMarketAccount["lastFundingRateTs"];
};
export async function velocitySdk() {
  // The browser entry supports pure SDK decoders without loading native gRPC.
  const sdk = await import("@velocity-exchange/sdk/lib/browser/index.js") as unknown as typeof import("@velocity-exchange/sdk");
  const config = sdk.configs.devnet;
  if (!config.PERP_MARKETS.length) throw new Error("Velocity SDK has no configured devnet markets.");
  const coder = sdk.VelocityCore.coder().accounts;
  return { sdk, config, coder };
}

export const velocity: MarketAdapter<PerpetualMarket> = {
  async discover() {
    const { sdk, config, coder } = await velocitySdk();
    const connection = await devnet();
    const program = new PublicKey(config.VELOCITY_PROGRAM_ID);
    const keys = config.PERP_MARKETS.map(m => sdk.VelocityCore.pdas.getPerpMarketPublicKeySync(program, m.marketIndex));
    const accounts = await connection.getMultipleAccountsInfo(keys);
    const observed = provenance("Velocity via Solana RPC");
    const markets = accounts.flatMap((info, index): PerpetualMarket[] => {
      if (!info?.owner.equals(program)) return [];
      const account = coder.decode<RawPerpMarket>("PerpMarket", info.data);
      return [{
        id: keys[index].toBase58(),
        title: Buffer.from(account.name).toString("utf8").replace(/\0+$/, "").trim(),
        status: Object.keys(account.status)[0],
        type: "perpetual",
        oraclePrice: account.market_stats.historical_oracle_data.last_oracle_price.toNumber()/sdk.PRICE_PRECISION.toNumber(),
        lastFill: account.last_fill_price.toNumber()/sdk.PRICE_PRECISION.toNumber(),
        fundingQuotePerBase: account.last_funding_rate.toNumber()/sdk.FUNDING_RATE_PRECISION.toNumber(),
        fundingTime: account.last_funding_rate_ts.toNumber(),
        provenance: observed,
      }];
    });
    return { markets, provenance: observed };
  },
};


