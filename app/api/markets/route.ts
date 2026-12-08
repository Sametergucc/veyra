import { predict } from "@/lib/server/predict";
import { upstreamError } from "@/lib/server/rpc";

export async function GET() {
  try {
    return Response.json(await predict.discover(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json({ error: upstreamError(error, "PREDICT discovery") }, { status: 503 });
  }
}
