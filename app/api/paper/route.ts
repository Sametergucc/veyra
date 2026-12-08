import { z } from "zod";
import {
  predict,
  predictionDetails,
  MarketUnavailable,
} from "@/lib/server/predict";
import { upstreamError } from "@/lib/server/rpc";
const address = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const parsed = z
    .object({
      market: address,
      outcome: z.enum(["YES", "NO"]),
      amount: z.string().max(14),
      action: z.enum(["buy", "sell", "settle"]),
    })
    .safeParse(Object.fromEntries(params));
  if (!parsed.success)
    return Response.json(
      { error: "Invalid paper quote request." },
      { status: 400 },
    );
  try {
    const { market, outcome, amount, action } = parsed.data;
    if (action === "settle") {
      const [detail] = await predictionDetails([market]);
      if (
        !detail ||
        detail.status !== "resolved" ||
        detail.resolution === "unresolved"
      )
        throw new MarketUnavailable("Verified resolution is unavailable.");
      return Response.json({ detail });
    }
    return Response.json(await predict.quote(market, outcome, amount, action));
  } catch (error) {
    if (error instanceof MarketUnavailable || error instanceof RangeError)
      return Response.json({ error: error.message }, { status: 422 });
    return Response.json(
      { error: upstreamError(error, "Paper quote") },
      { status: 503 },
    );
  }
}
