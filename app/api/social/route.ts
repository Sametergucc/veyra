import { PublicKey } from "@solana/web3.js";
import { profile } from "@/lib/server/social";
import { verified } from "@/lib/server/ownership";
export async function GET(request: Request) {
  const wallet = new URL(request.url).searchParams.get("wallet") || "";
  try {
    if (new PublicKey(wallet).toBase58() !== wallet) throw Error();
  } catch {
    return Response.json({ error: "Invalid public address." }, { status: 400 });
  }
  try {
    return Response.json(
      { ...(await profile(wallet)), verified: verified(wallet) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      {
        error:
          "Devnet wallet history unavailable. Retry after the RPC cooldown.",
      },
      { status: 503 },
    );
  }
}
