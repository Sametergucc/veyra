import { recentTraders } from "@/lib/server/social";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return Response.json(
      {
        ...(await recentTraders()),
        source: "Confirmed devnet PREDICT instructions",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      {
        error:
          "Recent program activity unavailable. Retry after the RPC cooldown.",
      },
      { status: 503 },
    );
  }
}
