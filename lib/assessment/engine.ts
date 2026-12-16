import { eap, type ScoredResponse } from "../irt/model";
import { generateRotation } from "../items/rotation";
import { generateSeries } from "../items/series";
import type { BlockId, GeneratedItem, ItemView } from "../items/types";
import { presentVerbal } from "../items/verbal";
import { VERBAL_BANK } from "../items/verbal-bank";
import { VERBAL_PRACTICE } from "../items/practice";
import { createRng, pick, shuffle } from "../rng";
import { PLAN, STEPS, TEST_VERSION, TIME_GRACE_MS, SESSION_TTL_MS, type StepInfo } from "./plan";

/**
 * Test engine as a pure, serializable state machine.
 * The server keeps the state encrypted (see lib/server/seal.ts) and never sends
 * the answer key to the client.
 */
export interface ResponseRecord {
  step: number;
  id: string;
  block: BlockId;
  practice: boolean;
  choice: number | null;
  correct: boolean;
  timedOut: boolean;
  /** Response time measured by the client (ms), capped by the server's measure. */
  rtMs: number;
  a: number;
  b: number;
  c: number;
}

export interface CurrentItem {
  step: number;
  id: string;
  block: BlockId;
  practice: boolean;
  key: number;
  nOptions: number;
  a: number;
  b: number;
  c: number;
  servedAt: number;
  limitMs: number;
  template?: number;
}

export interface SessionState {
  v: 1;
  testVersion: string;
  sessionId: string;
  seed: string;
  startedAt: number;
  step: number;
  responses: ResponseRecord[];
  current: CurrentItem | null;
  usedTemplates: number[];
  usedVerbal: string[];
}

export interface ServedItem {
  step: number;
  total: number;
  block: BlockId;
  blockTitle: string;
  blockDescription: string;
  blockIndex: number;
  blocks: number;
  practice: boolean;
  index: number;
  count: number;
  limitSec: number;
  view: ItemView;
}

/** Injected by the server: the MaRs-IB bank only exists there. */
export interface MarsProvider {
  select(theta: number, usedTemplates: readonly number[], seed: string): GeneratedItem & { template?: number };
  practice(index: number, seed: string): GeneratedItem;
  /** Number of distinct practice matrices available. */
  practiceCount: number;
  templateOf(id: string): number | undefined;
}

export class SessionError extends Error {}

export function createSession(sessionId: string, seed: string, now: number): SessionState {
  return {
    v: 1,
    testVersion: TEST_VERSION,
    sessionId,
    seed,
    startedAt: now,
    step: 0,
    responses: [],
    current: null,
    usedTemplates: [],
    usedVerbal: [],
  };
}

export const isFinished = (s: SessionState) => s.step >= STEPS.length;

export const scoredResponses = (s: SessionState): ScoredResponse[] =>
  s.responses.filter((r) => !r.practice).map((r) => ({ a: r.a, b: r.b, c: r.c, u: r.correct ? 1 : 0 }));

function generate(state: SessionState, info: StepInfo, mars: MarsProvider): GeneratedItem {
  const seed = `${state.seed}:${info.step}`;
  const { block } = info;
  if (info.practice) {
    // Practice items differ between sessions: each session draws its own order of the pool.
    const order = (n: number) => shuffle(createRng(`practice:${block.id}:${state.seed}`), [...Array(n).keys()]);
    switch (block.id) {
      case "matrices":
        return mars.practice(order(mars.practiceCount)[info.index % mars.practiceCount], seed);
      case "series":
        return generateSeries({ seed, level: 1, letters: info.index === 1 });
      case "rotation":
        return generateRotation({ seed, level: 1 });
      case "verbal":
      {
        const source = VERBAL_PRACTICE[order(VERBAL_PRACTICE.length)[info.index % VERBAL_PRACTICE.length]];
        return { ...presentVerbal(source, seed), id: `verbal-practice:${source.id}` };
      }
    }
  }
  const level = block.levels[info.index];
  switch (block.id) {
    case "matrices": {
      const { theta } = eap(scoredResponses(state));
      return mars.select(theta, state.usedTemplates, seed);
    }
    case "series":
      return generateSeries({ seed, level, letters: block.letterPositions?.includes(info.index) ?? false });
    case "rotation":
      return generateRotation({ seed, level });
    case "verbal": {
      const rng = createRng(`verbal-pick:${seed}`);
      const available = VERBAL_BANK.filter((v) => !state.usedVerbal.includes(v.id));
      const atLevel = available.filter((v) => v.level === level);
      const source = pick(rng, atLevel.length ? atLevel : available);
      return presentVerbal(source, seed);
    }
  }
}

/** Serves the item for the current step; the time limit starts here. */
export function serve(
  state: SessionState,
  now: number,
  mars: MarsProvider,
): { state: SessionState; item: ServedItem } {
  if (isFinished(state)) throw new SessionError("la sesión ya ha terminado");
  if (now - state.startedAt > SESSION_TTL_MS) throw new SessionError("la sesión ha caducado");
  if (state.current) throw new SessionError("ya hay una pregunta en curso");
  const info = STEPS[state.step];
  const g = generate(state, info, mars);
  const limitMs = info.block.limitSec * 1000;
  const template = g.block === "matrices" && !info.practice ? mars.templateOf(g.id) : undefined;
  const current: CurrentItem = {
    step: info.step,
    id: g.id,
    block: g.block,
    practice: info.practice,
    key: g.key,
    nOptions: g.view.options.length,
    ...g.params,
    servedAt: now,
    limitMs,
    template,
  };
  const next: SessionState = {
    ...state,
    current,
    usedTemplates: template !== undefined ? [...state.usedTemplates, template] : state.usedTemplates,
    usedVerbal:
      g.block === "verbal" && !info.practice ? [...state.usedVerbal, g.id.replace("verbal:", "")] : state.usedVerbal,
  };
  return {
    state: next,
    item: {
      step: info.step,
      total: STEPS.length,
      block: info.block.id,
      blockTitle: info.block.title,
      blockDescription: info.block.description,
      blockIndex: info.blockIndex,
      blocks: PLAN.length,
      practice: info.practice,
      index: info.index,
      count: info.practice ? info.block.practice : info.block.levels.length,
      limitSec: info.block.limitSec,
      view: g.view,
    },
  };
}

export interface AnswerOutcome {
  state: SessionState;
  /** Practice items only: shows whether the answer was right and which one was correct. */
  feedback?: { correct: boolean; key: number };
}

export function answer(
  state: SessionState,
  input: { step: number; choice: number | null; rtMs: number },
  now: number,
): AnswerOutcome {
  const cur = state.current;
  if (!cur) throw new SessionError("no hay ningún ítem pendiente");
  if (input.step !== cur.step) throw new SessionError("respuesta para un ítem distinto");
  if (input.choice !== null && (!Number.isInteger(input.choice) || input.choice < 0 || input.choice >= cur.nOptions))
    throw new SessionError("opción no válida");

  const serverMs = now - cur.servedAt;
  const timedOut = input.choice === null || serverMs > cur.limitMs + TIME_GRACE_MS;
  const correct = !timedOut && input.choice === cur.key;
  const rtMs = Math.max(0, Math.min(Math.round(Number(input.rtMs) || 0), serverMs));
  const record: ResponseRecord = {
    step: cur.step,
    id: cur.id,
    block: cur.block,
    practice: cur.practice,
    choice: timedOut ? null : input.choice,
    correct,
    timedOut,
    rtMs,
    a: cur.a,
    b: cur.b,
    c: cur.c,
  };
  return {
    state: { ...state, step: state.step + 1, current: null, responses: [...state.responses, record] },
    feedback: cur.practice ? { correct, key: cur.key } : undefined,
  };
}
