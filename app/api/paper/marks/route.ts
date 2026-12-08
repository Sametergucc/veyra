import { predictionDetails } from "@/lib/server/predict";
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("markets") ?? "").split(",");
  if (
    ids.length > 30 ||
    ids.some((id) => !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(id))
  )
    return Response.json(
      { error: "Invalid market selection." },
      { status: 400 },
    );
  try {
    return Response.json({ markets: await predictionDetails(ids) });
  } catch {
    return Response.json(
      { error: "Tracked PREDICT market observations unavailable." },
      { status: 503 },
    );
  }
}
