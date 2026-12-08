import { z } from "zod";
import { PublicKey } from "@solana/web3.js";
import { issue, prove } from "@/lib/server/ownership";
export async function POST(request: Request) {
  const b = z
    .object({
      wallet: z.string().max(44),
      id: z.string().uuid().optional(),
      signature: z.string().length(88).optional(),
    })
    .safeParse(await request.json().catch(() => null));
  if (!b.success)
    return Response.json({ error: "Invalid request" }, { status: 400 });
  const { wallet, id, signature } = b.data;
  try {
    new PublicKey(wallet);
    if (!id && !signature)
      return Response.json(issue(wallet, new URL(request.url).origin));
    if (id && signature && prove(wallet, id, signature))
      return Response.json({ verified: true });
  } catch {}
  return Response.json(
    { error: "Invalid or expired wallet proof." },
    { status: 400 },
  );
}
