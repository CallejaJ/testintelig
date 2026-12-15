import { eap } from "../irt/model";
import { toIq, type IqScore } from "../irt/score";
import type { BlockId } from "../items/types";
import { scoredResponses, type SessionState } from "./engine";
import { CALIBRATION_PHASE, MAX_RAPID_GUESS_RATIO, PLAN, RAPID_GUESS_MS } from "./plan";

export interface BlockProfile {
  id: BlockId;
  title: string;
  correct: number;
  total: number;
}

export interface TestResult {
  testVersion: string;
  sessionId: string;
  startedAt: number;
  completedAt: number;
  score: IqScore;
  blocks: BlockProfile[];
  quality: {
    rapidGuesses: number;
    rapidGuessRatio: number;
    timeouts: number;
  };
  certification: {
    eligible: boolean;
    reasons: string[];
  };
}

export function computeResult(state: SessionState, now: number): TestResult {
  const scored = state.responses.filter((r) => !r.practice);
  const score = toIq(eap(scoredResponses(state)));
  const rapidGuesses = scored.filter((r) => !r.timedOut && r.rtMs < RAPID_GUESS_MS).length;
  const rapidGuessRatio = scored.length ? rapidGuesses / scored.length : 0;

  const reasons: string[] = [];
  if (CALIBRATION_PHASE < 2)
    reasons.push("El test está en fase de calibración: los resultados se certificarán cuando existan normas propias (fase 2).");
  if (rapidGuessRatio > MAX_RAPID_GUESS_RATIO)
    reasons.push(`Más del ${MAX_RAPID_GUESS_RATIO * 100} % de las respuestas fueron demasiado rápidas (menos de ${RAPID_GUESS_MS / 1000} s).`);

  return {
    testVersion: state.testVersion,
    sessionId: state.sessionId,
    startedAt: state.startedAt,
    completedAt: now,
    score,
    blocks: PLAN.map((b) => {
      const rs = scored.filter((r) => r.block === b.id);
      return { id: b.id, title: b.title, correct: rs.filter((r) => r.correct).length, total: rs.length };
    }),
    quality: { rapidGuesses, rapidGuessRatio, timeouts: scored.filter((r) => r.timedOut).length },
    certification: { eligible: reasons.length === 0, reasons },
  };
}
