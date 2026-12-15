import "server-only";

/**
 * Ledger of the steps each session has already used.
 *
 * Session state travels encrypted in a token; without this ledger an old token could be
 * reused to answer a question again or to request a different item for the same step,
 * turning the final score into an answer oracle. Each (session, step, action) can be
 * claimed only once.
 */
export interface StepLedger {
  /** true if the key was unused (and is now marked); false if it was already used. */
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
 * Upstash Redis over REST (Vercel Marketplace integration): SET key 1 NX PX ttl.
 * Needed in production, where every serverless instance has its own memory.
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
    console.warn("[testintelig] No Redis configured: the anti-replay ledger only holds within each instance.");
  return new MemoryLedger();
}

export const stepLedger: StepLedger = createLedger();
