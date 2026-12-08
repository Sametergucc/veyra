import { requestSchema } from "@/lib/intelligence";
import { analyze } from "@/lib/server/ai";
export async function POST(req: Request) {
  if (!req.body)
    return Response.json({ error: "Missing context" }, { status: 400 });
  const reader = req.body.getReader(),
    decoder = new TextDecoder();
  let text = "",
    bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 16384) {
      await reader.cancel();
      return Response.json({ error: "Context too large" }, { status: 413 });
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    const { evidence, question } = requestSchema.parse(
      JSON.parse(text + decoder.decode()),
    );
    return Response.json(
      { ...(await analyze(evidence, question)), evidence },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Invalid research context" },
      { status: 400 },
    );
  }
}
