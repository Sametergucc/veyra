import { z } from "zod";
import { accounts, prepare } from "@/lib/server/execution";
const address = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
const keys = z.object({ wallet: address, market: address });
const schema = keys.extend({
  mode: z.literal("devnet"),
  type: z.literal("prediction"),
  action: z.enum(["buy", "sell", "claim"]),
  outcome: z.enum(["YES", "NO"]),
  amount: z.string().max(14),
});
function failure(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  const safe =
    /^(Insufficient|Market does|Unsupported|Invalid protected|Simulation failed|Enter a|Input exceeds)/.test(
      message,
    );
  return Response.json(
    {
      error: safe
        ? message
        : "Devnet account or RPC unavailable. Refresh and retry.",
    },
    { status: safe ? 422 : 503 },
  );
}
export async function POST(request: Request) {
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success)
    return Response.json({ error: "Invalid devnet intent." }, { status: 400 });
  try {
    return Response.json(await prepare(result.data));
  } catch (e) {
    return failure(e);
  }
}
export async function GET(request: Request) {
  const result = keys.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!result.success)
    return Response.json({ error: "Invalid address." }, { status: 400 });
  try {
    return Response.json(
      (await accounts(result.data.wallet, result.data.market)).position,
    );
  } catch (e) {
    return failure(e);
  }
}
