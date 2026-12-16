import { answer, createSession, isFinished, serve } from "@/lib/assessment/engine";
import { computeResult } from "@/lib/assessment/result";
import { SCORED_ITEMS, STEPS } from "@/lib/assessment/plan";
import { MARS_PRACTICE_COUNT, marsPractice, marsTemplateOf, selectMarsItem, MARS_ITEMS } from "@/lib/server/mars";
import { claimOf, commitmentOf } from "@/lib/attestation/commitment";

const mars = { select: selectMarsItem, practice: marsPractice, practiceCount: MARS_PRACTICE_COUNT, templateOf: marsTemplateOf };

function run(strategy: (key: number, practice: boolean, step: number) => number | null, rt = 5000) {
  let now = 1_000_000;
  let s = createSession("sess", "seed", now);
  const templates: number[] = [];
  while (!isFinished(s)) {
    const served = serve(s, now, mars);
    const cur = served.state.current!;
    if (cur.template !== undefined) templates.push(cur.template);
    now += rt;
    s = answer(served.state, { step: cur.step, choice: strategy(cur.key, cur.practice, cur.step), rtMs: rt }, now).state;
  }
  return { s, templates, now };
}

describe("test engine", () => {
  it("40 scored items + 8 practice items", () => {
    expect(SCORED_ITEMS).toBe(40);
    expect(STEPS).toHaveLength(48);
  });

  it("all correct gives a high IQ and all wrong a low one", () => {
    const all = run((k) => k);
    const none = run((k) => (k + 1) % 4);
    const hi = computeResult(all.s, all.now).score;
    const lo = computeResult(none.s, none.now).score;
    expect(hi.iq).toBeGreaterThan(130);
    expect(lo.iq).toBeLessThan(70);
    expect(hi.ci90[0]).toBeLessThanOrEqual(hi.iq);
  });

  it("adaptive matrices: 15 distinct templates and difficulty rises with correct answers", () => {
    const { templates, s } = run((k) => k);
    expect(templates).toHaveLength(15);
    expect(new Set(templates).size).toBe(15);
    const bs = s.responses.filter((r) => r.block === "matrices" && !r.practice).map((r) => r.b);
    expect(bs[bs.length - 1]).toBeGreaterThan(bs[0]);
  });

  it("a timed-out answer counts as wrong", () => {
    const now = 0;
    const served = serve(createSession("s", "x", now), now, mars);
    const cur = served.state.current!;
    const out = answer(served.state, { step: cur.step, choice: cur.key, rtMs: 1000 }, now + cur.limitMs + 10_000);
    expect(out.state.responses[0].correct).toBe(false);
    expect(out.state.responses[0].timedOut).toBe(true);
  });

  it("many rapid guesses block certification", () => {
    const { s, now } = run((k) => k, 800);
    const r = computeResult(s, now);
    expect(r.quality.rapidGuessRatio).toBeGreaterThan(0.2);
    expect(r.certification.eligible).toBe(false);
  });

  it("rejects answers to another item or invalid choices", () => {
    const served = serve(createSession("s", "x", 0), 0, mars);
    expect(() => answer(served.state, { step: 5, choice: 0, rtMs: 1 }, 1)).toThrow();
    expect(() => answer(served.state, { step: 0, choice: 9, rtMs: 1 }, 1)).toThrow();
  });

  it("the MaRs-IB bank has 384 clones of 64 templates", () => {
    expect(MARS_ITEMS).toHaveLength(384);
    expect(new Set(MARS_ITEMS.map((i) => i.template)).size).toBe(64);
  });

  it("the commitment is deterministic for the same result and salt", async () => {
    const { s, now } = run((k) => k);
    const claim = claimOf(computeResult(s, now));
    expect(await commitmentOf(claim, "ab")).toBe(await commitmentOf({ ...claim }, "ab"));
    expect(await commitmentOf(claim, "ab")).not.toBe(await commitmentOf(claim, "ac"));
  });
});

describe("practice items", () => {
  /** Ids of the practice items served in a session that always answers 0. */
  function practiceIds(seed: string): string[] {
    let s = createSession("s", seed, 0);
    const ids: string[] = [];
    let now = 1;
    while (!isFinished(s)) {
      const served = serve(s, now, mars);
      if (served.state.current!.practice) ids.push(served.state.current!.id);
      s = answer(served.state, { step: served.item.step, choice: 0, rtMs: 3000 }, now + 3000).state;
      now += 4000;
    }
    return ids;
  }

  it("differ between sessions for the fixed-pool blocks", () => {
    const fixed = (ids: string[]) => ids.filter((id) => id.startsWith("mars-practice:") || id.startsWith("verbal-practice:"));
    const sets = new Set(Array.from({ length: 12 }, (_, i) => fixed(practiceIds(`seed-${i}`)).join("|")));
    expect(sets.size).toBeGreaterThan(3);
  });

  it("never repeat within a session", () => {
    for (let i = 0; i < 12; i++) {
      const ids = practiceIds(`seed-${i}`);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
