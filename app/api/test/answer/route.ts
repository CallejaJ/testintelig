import { SessionError } from "@/lib/assessment/engine";
import { submitAnswer } from "@/lib/server/test-service";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object")
    return Response.json({ error: "Petición no válida." }, { status: 400 });
  const { token, step, choice, rtMs } = body as Record<string, unknown>;
  if (typeof step !== "number" || (choice !== null && typeof choice !== "number"))
    return Response.json({ error: "Petición no válida." }, { status: 400 });
  try {
    const out = await submitAnswer(token, { step, choice: choice as number | null, rtMs: Number(rtMs) });
    return Response.json(out, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof SessionError) return Response.json({ error: e.message }, { status: 409 });
    throw e;
  }
}
