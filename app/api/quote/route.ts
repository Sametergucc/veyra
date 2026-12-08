import { PublicKey } from "@solana/web3.js";
import { z } from "zod";
import { MarketUnavailable, predict } from "@/lib/server/predict";
import { upstreamError } from "@/lib/server/rpc";

const requestSchema = z.object({
  market: z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/),
  outcome: z.enum(["YES", "NO"]),
  amount: z.string().max(14),
});

export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = requestSchema.safeParse(params);
  if (!parsed.success) return Response.json({ error: "Select a market, outcome and valid amount." }, { status: 400 });
  const { market, outcome, amount } = parsed.data;
  try {
    new PublicKey(market);
  } catch {
    return Response.json({ error: "Invalid market address." }, { status: 400 });
  }
  try {
    return Response.json(await predict.quote(market, outcome, amount), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof RangeError || error instanceof MarketUnavailable) {
      return Response.json({ error: error.message }, { status: error instanceof RangeError ? 400 : 422 });
    }
    return Response.json({ error: upstreamError(error, "PREDICT quote") }, { status: 503 });
  }
}
