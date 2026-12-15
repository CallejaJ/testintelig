import type { TestResult } from "../assessment/result";

/**
 * Cryptographic commitment to the result (step 4: on-chain certification).
 *
 * Only this hash will be published on-chain, never personal data:
 *   commitment = SHA-256( canonical JSON of the result ‖ salt )
 * The person keeps the salt and the result; with them anyone can check that the
 * published hash matches that score, test version and date.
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

/** Deterministic serialization: sorted keys, no whitespace. */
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

/** Returns the hash as 0x… (bytes32), ready for an EAS schema. */
export async function commitmentOf(claim: ResultClaim, saltHex: string): Promise<`0x${string}`> {
  const data = new TextEncoder().encode(`${canonicalJson(claim)}|${saltHex}`);
  return `0x${hex(await crypto.subtle.digest("SHA-256", data))}`;
}

export function randomSalt(): string {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return hex(b.buffer);
}
