import type { TestResult } from "../assessment/result";

/**
 * Compromiso criptográfico del resultado (paso 4: certificación on-chain).
 *
 * En la cadena solo se publicará este hash, nunca datos personales:
 *   commitment = SHA-256( JSON canónico del resultado ‖ sal )
 * La persona conserva la sal y el resultado; con ellos cualquiera puede comprobar
 * que el hash publicado corresponde a esa puntuación, versión del test y fecha.
 */
export interface ResultClaim {
  testVersion: string;
  sessionId: string;
  completedAt: string; // ISO 8601
  iq: number;
  ci90: [number, number];
  percentile: number;
  theta: number;
  se: number;
}

export function claimOf(result: TestResult): ResultClaim {
  return {
    testVersion: result.testVersion,
    sessionId: result.sessionId,
    completedAt: new Date(result.completedAt).toISOString(),
    iq: result.score.iq,
    ci90: result.score.ci90,
    percentile: result.score.percentile,
    theta: Math.round(result.score.theta * 10000) / 10000,
    se: Math.round(result.score.se * 10000) / 10000,
  };
}

/** Serialización determinista: claves ordenadas, sin espacios. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  return JSON.stringify(value);
}

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Devuelve el hash como 0x… (bytes32), listo para un esquema EAS. */
export async function commitmentOf(claim: ResultClaim, saltHex: string): Promise<`0x${string}`> {
  const data = new TextEncoder().encode(`${canonicalJson(claim)}|${saltHex}`);
  return `0x${hex(await crypto.subtle.digest("SHA-256", data))}`;
}

export function randomSalt(): string {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return hex(b.buffer);
}
