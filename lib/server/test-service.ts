import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { answer, createSession, isFinished, serve, SessionError, type ServedItem, type SessionState } from "@/lib/assessment/engine";
import { computeResult, type TestResult } from "@/lib/assessment/result";
import { claimOf, commitmentOf, randomSalt, type ResultClaim } from "@/lib/attestation/commitment";
import { MARS_PRACTICE_COUNT, marsPractice, marsTemplateOf, selectMarsItem } from "./mars";
import { seal, unseal } from "./seal";
import { responseSink } from "./response-sink";
import { stepLedger } from "./step-ledger";
import { SESSION_TTL_MS } from "@/lib/assessment/plan";

const mars = { select: selectMarsItem, practice: marsPractice, practiceCount: MARS_PRACTICE_COUNT, templateOf: marsTemplateOf };
const SESSION = "session/v1";
const RESULT = "result/v1";

export type Feedback = { correct: boolean; key: number };

export interface FinishedTest {
  result: TestResult;
  certificate: {
    claim: ResultClaim;
    salt: string;
    commitment: `0x${string}`;
    /** Server-sealed proof that it issued this result (for step 4). */
    resultToken: string;
  };
}

export type AnswerResponse =
  | { done: false; token: string; feedback?: Feedback }
  | ({ done: true; feedback?: Feedback } & FinishedTest);

function open(token: unknown): SessionState {
  const state = unseal<SessionState>(SESSION, token);
  if (!state || state.v !== 1) throw new SessionError("sesión no válida");
  return state;
}

export function startTest(now = Date.now()): { token: string } {
  return { token: seal(SESSION, createSession(randomUUID(), randomBytes(16).toString("hex"), now)) };
}

/** Marks (session, step, action) as used, so an old token cannot be replayed. */
async function claimOnce(state: SessionState, action: "serve" | "answer", step: number) {
  if (!(await stepLedger.claim(`${state.sessionId}:${action}:${step}`, SESSION_TTL_MS)))
    throw new SessionError("esta pregunta ya se usó; no se puede repetir");
}

export async function nextItem(token: unknown, now = Date.now()): Promise<{ token: string; item: ServedItem }> {
  const { state, item } = serve(open(token), now, mars);
  await claimOnce(state, "serve", item.step);
  return { token: seal(SESSION, state), item };
}

export async function submitAnswer(
  token: unknown,
  input: { step: number; choice: number | null; rtMs: number },
  now = Date.now(),
): Promise<AnswerResponse> {
  const { state, feedback } = answer(open(token), input, now);
  await claimOnce(state, "answer", input.step);
  if (!isFinished(state)) return { done: false, token: seal(SESSION, state), feedback };

  const result = computeResult(state, now);
  const claim = claimOf(result);
  const salt = randomSalt();
  const commitment = await commitmentOf(claim, salt);
  await responseSink.record(result, state.responses);
  return {
    done: true,
    feedback,
    result,
    certificate: {
      claim,
      salt,
      commitment,
      resultToken: seal(RESULT, { claim, commitment, eligible: result.certification.eligible }),
    },
  };
}
