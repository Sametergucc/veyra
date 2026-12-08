import { velocity } from "@/lib/server/velocity";
export async function GET() {
  try {
    return Response.json(await velocity.discover());
  } catch {
    return Response.json(
      { error: "Velocity reads unavailable." },
      { status: 503 },
    );
  }
}
