import { PublicKey } from "@solana/web3.js";
import { predictClient } from "@/lib/server/predict";
import { fetchMarkets } from "@/lib/server/vendor/pm-amm-helpers";
export async function GET(r: Request) {
  try {
    const ids = (new URL(r.url).searchParams.get("markets") || "")
      .split(",")
      .slice(0, 20)
      .map((v) => new PublicKey(v));
    const sdk = await predictClient();
    const accounts = await fetchMarkets(sdk, ids);
    return Response.json({
      resolved: ids
        .filter(
          (_, i) =>
            accounts[i]?.resolved &&
            accounts[i]?.collateralMint.equals(sdk.collateralMint),
        )
        .map((a) => a.toBase58()),
    });
  } catch {
    return Response.json(
      { error: "Resolution check unavailable." },
      { status: 503 },
    );
  }
}
