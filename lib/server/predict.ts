import { PmAmmClient, type MarketAccount } from "@pm-amm/sdk";
import { getMint } from "@solana/spl-token";
import { PublicKey } from "@solana/web3.js";
import type {
  PredictionAdapter,
  PredictionMarket,
  Provenance,
} from "@/lib/domain";
import { parseAmount } from "@/lib/amount";
import { devnet, provenance } from "./rpc";
import {
  fetchMarkets,
  marketState,
  minOutput,
  quoteSwap,
} from "./vendor/pm-amm-helpers";

const PROGRAM = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");
const SOURCE = "PREDICT pm-AMM via Solana RPC";
const QUOTE_TTL = 15_000;

export class MarketUnavailable extends Error {}

export async function predictClient() {
  return PmAmmClient.readOnly(await devnet(), PROGRAM, MINT);
}

function describe(
  id: string,
  market: MarketAccount,
  observed: Provenance,
  now: number,
): PredictionMarket | null {
  if (!market.collateralMint.equals(MINT)) return null;
  const state = marketState(market, now);
  if (
    ![state.x, state.y, state.lEff].every(
      (value) =>
        Number.isFinite(value) && value >= 1 && value < Number.MAX_SAFE_INTEGER,
    )
  )
    return null;
  return {
    id,
    type: "prediction",
    title: Buffer.from(market.name).toString("utf8").replace(/\0+$/, ""),
    expiry: new Date(market.endTs.toNumber() * 1000).toISOString(),
    resolution:
      state.winner === "yes"
        ? "YES"
        : state.winner === "no"
          ? "NO"
          : "unresolved",
    status:
      state.resolved || state.winner
        ? "resolved"
        : state.expired
          ? "expired"
          : "active",
    yesPrice: state.price,
    noPrice: 1 - state.price,
    liquidity: {
      yesReserveRaw: String(Math.floor(state.x)),
      noReserveRaw: String(Math.floor(state.y)),
    },
    provenance: observed,
  };
}

export async function predictionDetails(ids: string[]) {
  const sdk = await predictClient();
  const accounts = await fetchMarkets(
    sdk,
    ids.map((id) => new PublicKey(id)),
  );
  const time = Date.now(),
    observed = provenance(SOURCE, time, 30000);
  return accounts.flatMap((account, i) => {
    if (!account || !account.collateralMint.equals(MINT)) return [];
    if (
      account.resolved &&
      (account.winningSide === 1 || account.winningSide === 2)
    ) {
      const yes = account.winningSide === 1;
      return [
        {
          id: ids[i],
          title: Buffer.from(account.name).toString("utf8").replace(/\0+$/, ""),
          type: "prediction",
          status: "resolved",
          resolution: yes ? "YES" : "NO",
          yesPrice: yes ? 1 : 0,
          noPrice: yes ? 0 : 1,
          expiry: new Date(account.endTs.toNumber() * 1000).toISOString(),
          liquidity: { yesReserveRaw: "0", noReserveRaw: "0" },
          provenance: observed,
        } satisfies PredictionMarket,
      ];
    }
    const details = describe(
      ids[i],
      account,
      observed,
      Math.floor(time / 1000),
    );
    return details ? [details] : [];
  });
}
let discovery: ReturnType<PredictionAdapter["discover"]> | undefined;
let refreshAfter = 0;
async function discover() {
  const client = await predictClient();
  const accounts = await client.fetchAllMarkets(443);
  const time = Date.now();
  const observed = provenance(SOURCE, time, 30_000);
  const now = Math.floor(time / 1000);
  const markets = accounts.flatMap(({ publicKey, account }) => {
    const market = describe(publicKey.toBase58(), account, observed, now);
    return market?.status === "active" && account.startTs.toNumber() <= now
      ? [market]
      : [];
  });
  const smallerReserve = (market: PredictionMarket) =>
    Math.min(
      Number(market.liquidity.yesReserveRaw),
      Number(market.liquidity.noReserveRaw),
    );
  markets.sort(
    (a, b) =>
      smallerReserve(b) - smallerReserve(a) || b.expiry.localeCompare(a.expiry),
  );
  return { markets, provenance: observed };
}

export const predict: PredictionAdapter = {
  discover() {
    if (discovery && Date.now() < refreshAfter) return discovery;
    const pending = discover();
    discovery = pending;
    refreshAfter = Date.now() + 15_000;
    void pending.catch(() => {
      if (discovery === pending) discovery = undefined;
    });
    return pending;
  },

  async quote(id, outcome, amount, action = "buy") {
    const raw = parseAmount(amount);
    const client = await predictClient();
    const connection = await devnet();
    const [market, mint] = await Promise.all([
      client.fetchMarket(new PublicKey(id)),
      getMint(connection, MINT),
    ]);
    if (!mint.isInitialized || mint.decimals !== 6)
      throw new MarketUnavailable(
        "The devnet collateral mint must have six decimals.",
      );
    const time = Date.now();
    const now = Math.floor(time / 1000);
    const observed = provenance(SOURCE, time, QUOTE_TTL);
    const details = market && describe(id, market, observed, now);
    if (
      !market ||
      details?.status !== "active" ||
      market.startTs.toNumber() > now
    ) {
      throw new MarketUnavailable(
        "This market is unavailable, expired, resolved or lacks usable liquidity.",
      );
    }
    observed.staleAt = new Date(
      Math.min(time + QUOTE_TTL, Date.parse(details.expiry)),
    ).toISOString();
    const direction =
      action === "buy"
        ? outcome === "YES"
          ? "usdcToYes"
          : "usdcToNo"
        : outcome === "YES"
          ? "yesToUsdc"
          : "noToUsdc";
    const quote = quoteSwap(market, direction, raw, now);
    if (
      !Number.isSafeInteger(quote.out) ||
      quote.out > Math.floor(Number.MAX_SAFE_INTEGER / 10_000)
    ) {
      throw new MarketUnavailable(
        "Quote output is outside the supported precision range.",
      );
    }
    const minimum = minOutput(quote);
    if (minimum <= 0)
      throw new MarketUnavailable(
        "The protected output is zero for this amount.",
      );
    return {
      marketId: id,
      outcome,
      inputRaw: String(raw),
      outputRaw: String(quote.out),
      feeRaw: String(quote.fee),
      minimumOutputRaw: String(minimum),
      slippageBps: 100,
      provenance: observed,
    };
  },
};
