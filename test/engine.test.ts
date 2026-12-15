import { describe, expect, it } from "vitest";
import { answer, createSession, isFinished, serve } from "@/lib/test/engine";
import { computeResult } from "@/lib/test/result";
import { SCORED_ITEMS, STEPS } from "@/lib/test/plan";
import { marsPractice, marsTemplateOf, selectMarsItem, MARS_ITEMS } from "@/server/mars";
import { claimOf, commitmentOf } from "@/lib/attestation/commitment";

const mars = { select: selectMarsItem, practice: marsPractice, templateOf: marsTemplateOf };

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

describe("motor del test", () => {
  it("40 ítems puntuables + 8 de práctica", () => {
    expect(SCORED_ITEMS).toBe(40);
    expect(STEPS).toHaveLength(48);
  });

  it("acertar todo da un CI alto y fallar todo uno bajo", () => {
    const all = run((k) => k);
    const none = run((k) => (k + 1) % 4);
    const hi = computeResult(all.s, all.now).score;
    const lo = computeResult(none.s, none.now).score;
    expect(hi.iq).toBeGreaterThan(130);
    expect(lo.iq).toBeLessThan(70);
    expect(hi.ci90[0]).toBeLessThanOrEqual(hi.iq);
  });

  it("matrices adaptativas: 15 plantillas distintas y sube la dificultad si aciertas", () => {
    const { templates, s } = run((k) => k);
    expect(templates).toHaveLength(15);
    expect(new Set(templates).size).toBe(15);
    const bs = s.responses.filter((r) => r.block === "matrices" && !r.practice).map((r) => r.b);
    expect(bs[bs.length - 1]).toBeGreaterThan(bs[0]);
  });

  it("una respuesta fuera de tiempo cuenta como fallo", () => {
    const now = 0;
    const served = serve(createSession("s", "x", now), now, mars);
    const cur = served.state.current!;
    const out = answer(served.state, { step: cur.step, choice: cur.key, rtMs: 1000 }, now + cur.limitMs + 10_000);
    expect(out.state.responses[0].correct).toBe(false);
    expect(out.state.responses[0].timedOut).toBe(true);
  });

  it("muchas adivinanzas rápidas impiden la certificación", () => {
    const { s, now } = run((k) => k, 800);
    const r = computeResult(s, now);
    expect(r.quality.rapidGuessRatio).toBeGreaterThan(0.2);
    expect(r.certification.eligible).toBe(false);
  });

  it("rechaza respuestas a otro ítem u opciones inválidas", () => {
    const served = serve(createSession("s", "x", 0), 0, mars);
    expect(() => answer(served.state, { step: 5, choice: 0, rtMs: 1 }, 1)).toThrow();
    expect(() => answer(served.state, { step: 0, choice: 9, rtMs: 1 }, 1)).toThrow();
  });

  it("el banco MaRs-IB tiene 384 clones de 64 plantillas", () => {
    expect(MARS_ITEMS).toHaveLength(384);
    expect(new Set(MARS_ITEMS.map((i) => i.template)).size).toBe(64);
  });

  it("el compromiso es determinista para el mismo resultado y sal", async () => {
    const { s, now } = run((k) => k);
    const claim = claimOf(computeResult(s, now));
    expect(await commitmentOf(claim, "ab")).toBe(await commitmentOf({ ...claim }, "ab"));
    expect(await commitmentOf(claim, "ab")).not.toBe(await commitmentOf(claim, "ac"));
  });
});
