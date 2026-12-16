import { SessionError } from "@/lib/assessment/engine";
import { nextItem } from "@/lib/server/test-service";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    return Response.json(await nextItem(body?.token), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof SessionError) return Response.json({ error: e.message }, { status: 409 });
    throw e;
  }
}
