import { startTest } from "@/lib/server/test-service";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || body.consent !== true)
    return Response.json({ error: "Debes aceptar el aviso antes de empezar." }, { status: 400 });
  return Response.json(startTest(), { headers: { "Cache-Control": "no-store" } });
}
