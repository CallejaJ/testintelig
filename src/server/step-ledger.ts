import "server-only";

/**
 * Registro de pasos ya usados de cada sesión.
 *
 * El estado de la sesión viaja cifrado en un token; sin este registro alguien podría
 * reutilizar un token antiguo para volver a responder una pregunta o pedir otra distinta
 * para el mismo paso, y usar el resultado final como oráculo de respuestas correctas.
 * Cada (sesión, paso, acción) solo puede reclamarse una vez.
 */
export interface StepLedger {
  /** true si la clave no estaba usada (y queda marcada); false si ya se usó. */
  claim(key: string, ttlMs: number): Promise<boolean>;
}

export class MemoryLedger implements StepLedger {
  private used = new Map<string, number>();

  async claim(key: string, ttlMs: number, now = Date.now()): Promise<boolean> {
    if (this.used.size > 50_000) for (const [k, exp] of this.used) if (exp <= now) this.used.delete(k);
    const exp = this.used.get(key);
    if (exp !== undefined && exp > now) return false;
    this.used.set(key, now + ttlMs);
    return true;
  }
}

/**
 * Upstash Redis por REST (integración de Vercel Marketplace): SET key 1 NX PX ttl.
 * Necesario en producción, donde cada instancia serverless tiene su propia memoria.
 */
export class UpstashLedger implements StepLedger {
  constructor(
    private url: string,
    private token: string,
    private fetchImpl: typeof fetch = fetch,
  ) {}

  async claim(key: string, ttlMs: number): Promise<boolean> {
    const res = await this.fetchImpl(this.url.replace(/\/$/, ""), {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(["SET", `testintelig:step:${key}`, "1", "NX", "PX", String(ttlMs)]),
    });
    if (!res.ok) throw new Error(`Upstash respondió ${res.status}`);
    const json = (await res.json()) as { result: string | null };
    return json.result === "OK";
  }
}

function createLedger(): StepLedger {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return new UpstashLedger(url, token);
  if (process.env.NODE_ENV === "production")
    console.warn("[testintelig] Sin Redis: el registro anti-repetición solo vale dentro de cada instancia.");
  return new MemoryLedger();
}

export const stepLedger: StepLedger = createLedger();
