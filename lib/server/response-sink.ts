import "server-only";
import type { ResponseRecord } from "@/lib/assessment/engine";
import type { TestResult } from "@/lib/assessment/result";

/**
 * Destination of anonymous responses used to calibrate in-house items (phase 1).
 * Nothing is stored yet; once there is a database (e.g. Postgres from the Vercel
 * Marketplace) another implementation of this interface is enough.
 */
export interface ResponseSink {
  record(result: TestResult, responses: ResponseRecord[]): Promise<void>;
}

class NoopSink implements ResponseSink {
  async record() {}
}

export const responseSink: ResponseSink = new NoopSink();
