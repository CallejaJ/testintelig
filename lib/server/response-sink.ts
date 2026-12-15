import "server-only";
import type { ResponseRecord } from "@/lib/assessment/engine";
import type { TestResult } from "@/lib/assessment/result";

/**
 * Destino de las respuestas anónimas para calibrar los ítems propios (fase 1).
 * Hoy no se guarda nada; cuando haya base de datos (p. ej. Postgres de Vercel
 * Marketplace) basta con otra implementación de esta interfaz.
 */
export interface ResponseSink {
  record(result: TestResult, responses: ResponseRecord[]): Promise<void>;
}

class NoopSink implements ResponseSink {
  async record() {}
}

export const responseSink: ResponseSink = new NoopSink();
