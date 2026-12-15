/**
 * Pruebas adversarias: intentan romper el test o hacer trampas como lo haría un usuario
 * malicioso. Si alguna falla, se arregla el código, no la prueba.
 */
import { canonical, generateRotationWithShapes, allCubesVisible, type Vec3 } from "@/lib/items/rotation";
import { generateSeries, SPANISH_ALPHABET } from "@/lib/items/series";
import { answer, createSession, serve, SessionError } from "@/lib/assessment/engine";
import { computeResult } from "@/lib/assessment/result";
import { STEPS, SESSION_TTL_MS, TIME_GRACE_MS } from "@/lib/assessment/plan";
import { eap } from "@/lib/irt/model";
import { toIq } from "@/lib/irt/score";
import { canonicalJson, claimOf, commitmentOf } from "@/lib/attestation/commitment";
import { marsPractice, marsTemplateOf, selectMarsItem } from "@/lib/server/mars";

const mars = { select: selectMarsItem, practice: marsPractice, templateOf: marsTemplateOf };

beforeAll(() => {
  process.env.SESSION_SECRET = "test-secret";
});

// ---------- Servicio HTTP: tokens y repeticiones ----------

describe("tokens de sesión", () => {
  it("rechaza un token manipulado (un solo byte cambiado)", async () => {
    const { startTest, nextItem } = await import("@/lib/server/test-service");
    const { token } = startTest(0);
    const bytes = Buffer.from(token, "base64url");
    bytes[bytes.length - 1] ^= 1;
    await expect(nextItem(bytes.toString("base64url"), 1)).rejects.toThrow(SessionError);
  });

  it("rechaza basura, tokens vacíos, no-strings y tokens enormes", async () => {
    const { nextItem } = await import("@/lib/server/test-service");
    for (const bad of ["", "abc", null, undefined, 42, {}, "x".repeat(100_000)])
      await expect(nextItem(bad, 1)).rejects.toThrow(SessionError);
  });

  it("no acepta un token sellado con otra clave", async () => {
    const { startTest, nextItem } = await import("@/lib/server/test-service");
    const { token } = startTest(0);
    process.env.SESSION_SECRET = "otra-clave";
    try {
      await expect(nextItem(token, 1)).rejects.toThrow(SessionError);
    } finally {
      process.env.SESSION_SECRET = "test-secret";
    }
  });

  it("no acepta el token de resultado como token de sesión", async () => {
    const { seal } = await import("@/lib/server/seal");
    const { nextItem } = await import("@/lib/server/test-service");
    const forged = seal("result/v1", createSession("s", "x", 0));
    await expect(nextItem(forged, 1)).rejects.toThrow(SessionError);
  });

  it("no deja responder dos veces la misma pregunta reutilizando un token antiguo", async () => {
    const { startTest, nextItem, submitAnswer } = await import("@/lib/server/test-service");
    const t0 = startTest(0).token;
    const { token, item } = await nextItem(t0, 1);
    await submitAnswer(token, { step: item.step, choice: 0, rtMs: 3000 }, 3000);
    await expect(submitAnswer(token, { step: item.step, choice: 1, rtMs: 3000 }, 3500)).rejects.toThrow(SessionError);
  });

  it("no deja pedir otra pregunta distinta para el mismo paso con el mismo token", async () => {
    const { startTest, nextItem } = await import("@/lib/server/test-service");
    const t0 = startTest(0).token;
    await nextItem(t0, 1);
    await expect(nextItem(t0, 2)).rejects.toThrow(SessionError);
  });

  it("no permite usar el resultado final como oráculo probando opciones en la última pregunta", async () => {
    const { startTest, nextItem, submitAnswer } = await import("@/lib/server/test-service");
    let token = startTest(0).token;
    let now = 1;
    let last: { token: string; step: number } | null = null;
    for (let i = 0; i < STEPS.length; i++) {
      const n = await nextItem(token, now);
      now += 3000;
      if (i === STEPS.length - 1) last = { token: n.token, step: n.item.step };
      const r = await submitAnswer(n.token, { step: n.item.step, choice: 0, rtMs: 3000 }, now);
      if (!r.done) token = r.token;
    }
    await expect(submitAnswer(last!.token, { step: last!.step, choice: 1, rtMs: 3000 }, now + 1)).rejects.toThrow(SessionError);
  });
});

// ---------- Motor ----------

describe("motor: entradas hostiles", () => {
  const fresh = () => serve(createSession("s", "seed", 0), 0, mars).state;

  it("rechaza opciones fraccionarias, negativas, NaN o fuera de rango", () => {
    const s = fresh();
    for (const choice of [1.5, -1, Number.NaN, Infinity, 4, 99])
      expect(() => answer(s, { step: 0, choice, rtMs: 3000 }, 3000)).toThrow(SessionError);
  });

  it("no se puede inflar el tiempo de respuesta para esquivar el filtro de adivinanza rápida", () => {
    const s = fresh();
    const out = answer(s, { step: 0, choice: 0, rtMs: 60_000 }, 500);
    expect(out.state.responses[0].rtMs).toBe(500);
  });

  it("un tiempo negativo o no numérico no rompe nada", () => {
    const s = fresh();
    expect(answer(s, { step: 0, choice: 0, rtMs: -5 }, 3000).state.responses[0].rtMs).toBe(0);
    expect(answer(s, { step: 0, choice: 0, rtMs: Number.NaN }, 3000).state.responses[0].rtMs).toBe(0);
  });

  it("justo en el límite + margen aún vale; un milisegundo después ya no", () => {
    const s = fresh();
    const cur = s.current!;
    const atLimit = answer(s, { step: 0, choice: cur.key, rtMs: 1 }, cur.limitMs + TIME_GRACE_MS);
    const late = answer(s, { step: 0, choice: cur.key, rtMs: 1 }, cur.limitMs + TIME_GRACE_MS + 1);
    expect(atLimit.state.responses[0].correct).toBe(true);
    expect(late.state.responses[0].correct).toBe(false);
  });

  it("no se puede pedir otra pregunta sin responder la actual ni responder sin pregunta", () => {
    const s = fresh();
    expect(() => serve(s, 1, mars)).toThrow(SessionError);
    const answered = answer(s, { step: 0, choice: 0, rtMs: 3000 }, 3000).state;
    expect(() => answer(answered, { step: 1, choice: 0, rtMs: 3000 }, 4000)).toThrow(SessionError);
  });

  it("una sesión caducada no sirve más preguntas", () => {
    expect(() => serve(createSession("s", "x", 0), SESSION_TTL_MS + 1, mars)).toThrow(SessionError);
  });

  it("las preguntas de práctica no cambian la puntuación", () => {
    const play = (practiceRight: boolean) => {
      let now = 0;
      let s = createSession("s", "same-seed", 0);
      for (let i = 0; i < STEPS.length; i++) {
        s = serve(s, now, mars).state;
        const cur = s.current!;
        now += 3000;
        const choice = cur.practice ? (practiceRight ? cur.key : (cur.key + 1) % cur.nOptions) : cur.key;
        s = answer(s, { step: cur.step, choice, rtMs: 3000 }, now).state;
      }
      return computeResult(s, now).score.theta;
    };
    expect(play(true)).toBeCloseTo(play(false), 10);
  });

  it("lo que recibe el cliente no contiene la clave ni los parámetros del ítem", () => {
    const { item } = serve(createSession("s", "x", 0), 0, mars);
    const json = JSON.stringify(item);
    expect(json).not.toMatch(/"key"|"a":|"b":|"c":|mars:|template/);
  });

  it("la posición de la respuesta correcta no es predecible", () => {
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 400; i++) {
      const s = serve(createSession("s", `seed-${i}`, 0), 0, mars).state;
      // paso 0 = práctica de matrices; avanzamos hasta el primer ítem puntuable
      let st = answer(s, { step: 0, choice: 0, rtMs: 3000 }, 3000).state;
      st = serve(st, 3000, mars).state;
      st = answer(st, { step: 1, choice: 0, rtMs: 3000 }, 6000).state;
      st = serve(st, 6000, mars).state;
      counts[st.current!.key]++;
    }
    for (const c of counts) expect(c).toBeGreaterThan(60);
  });
});

// ---------- Ítems: ambigüedad y corrección ----------

/** Reglas alternativas sencillas que una persona razonable podría ver en la serie. */
function alternativeContinuations(t: number[]): number[] {
  const out: number[] = [];
  const n = t.length;
  const d = t.slice(1).map((x, i) => x - t[i]);
  if (d.every((x) => x === d[0])) out.push(t[n - 1] + d[0]);
  const d2 = d.slice(1).map((x, i) => x - d[i]);
  if (d2.length >= 2 && d2.every((x) => x === d2[0])) out.push(t[n - 1] + d[d.length - 1] + d2[0]);
  if (t.every((x) => x !== 0)) {
    const r = t.slice(1).map((x, i) => x / t[i]);
    if (r.every((x) => x === r[0])) out.push(t[n - 1] * r[0]);
  }
  if (t.slice(2).every((x, i) => x === t[i] + t[i + 1])) out.push(t[n - 1] + t[n - 2]);
  if (n >= 5) {
    // dos series intercaladas, cada una aritmética
    const even = t.filter((_, i) => i % 2 === 0), odd = t.filter((_, i) => i % 2 === 1);
    const ar = (s: number[]) => s.length >= 2 && s.slice(1).every((x, i) => x - s[i] === s[1] - s[0]);
    if (ar(even) && ar(odd)) {
      const s = n % 2 === 0 ? even : odd;
      out.push(s[s.length - 1] + (s[1] - s[0]));
    }
  }
  return out;
}

describe("series: no hay dos respuestas defendibles", () => {
  for (const letters of [false, true])
    it(`${letters ? "letras" : "números"}: ninguna regla sencilla alternativa lleva a un distractor`, () => {
      const problems: string[] = [];
      for (let level = 1; level <= 5; level++)
        for (let i = 0; i < 300; i++) {
          const item = generateSeries({ seed: `amb-${level}-${i}`, level, letters });
          if (item.view.kind !== "series") throw new Error();
          const toNum = (x: string) => (letters ? SPANISH_ALPHABET.indexOf(x) : Number(x));
          const terms = item.view.terms.map(toNum);
          const answerValue = toNum(item.view.options[item.key]);
          const alts = alternativeContinuations(terms);
          for (const alt of alts)
            if (alt !== answerValue && item.view.options.map(toNum).includes(alt))
              problems.push(`${item.features.rule}: ${item.view.terms.join(",")} → ${item.view.options[item.key]} pero también ${alt}`);
        }
      expect(problems.slice(0, 5)).toEqual([]);
    });

  it("la respuesta correcta sigue la regla sencilla cuando la serie la tiene", () => {
    const problems: string[] = [];
    for (let level = 1; level <= 5; level++)
      for (let i = 0; i < 300; i++) {
        const item = generateSeries({ seed: `ok-${level}-${i}`, level, letters: false });
        if (item.view.kind !== "series") throw new Error();
        const terms = item.view.terms.map(Number);
        const alts = alternativeContinuations(terms);
        const ans = Number(item.view.options[item.key]);
        if (alts.length && !alts.includes(ans)) problems.push(`${item.features.rule}: ${terms.join(",")} → ${ans} (esperado ${alts})`);
      }
    expect(problems.slice(0, 5)).toEqual([]);
  });
});

describe("rotación: comprobación geométrica independiente", () => {
  it("la opción correcta es la misma figura y ningún distractor lo es", () => {
    for (let level = 1; level <= 5; level++)
      for (let i = 0; i < 40; i++) {
        const { item, reference, options } = generateRotationWithShapes({ seed: `geo-${level}-${i}`, level });
        const ref = canonical(reference);
        options.forEach((o, k) => {
          expect(o).toHaveLength(reference.length);
          expect(canonical(o) === ref).toBe(k === item.key);
        });
      }
  });

  it("un cubo totalmente tapado por otros se detecta", () => {
    // Bloque 2×2×2 con un cubo extra justo detrás (lado opuesto a quien mira)
    const block: Vec3[] = [];
    for (const x of [1, 2]) for (const y of [1, 2]) for (const z of [1, 2]) block.push([x, y, z]);
    expect(allCubesVisible([[0, 0, 0], ...block])).toBe(false); // escondido detrás
    // Cubo cuya única cara visible (la de arriba) tapa otro cubo encima: no se ve nada de él
    expect(allCubesVisible([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1]])).toBe(false);
    // Una fila y una L planas: se ven todos los cubos
    expect(allCubesVisible([[0, 0, 0], [1, 0, 0], [2, 0, 0]])).toBe(true);
    expect(allCubesVisible([[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 2, 0]])).toBe(true);
  });
});

// ---------- Puntuación y compromiso ----------

describe("puntuación en extremos", () => {
  it("todo acierto o todo fallo en ítems muy difíciles/fáciles da valores finitos y recortados", () => {
    const hard = Array.from({ length: 40 }, () => ({ a: 2.5, b: 4, c: 0.25, u: 1 as const }));
    const easy = Array.from({ length: 40 }, () => ({ a: 2.5, b: -4, c: 0.25, u: 0 as const }));
    for (const rs of [hard, easy]) {
      const s = toIq(eap(rs));
      expect(Number.isFinite(s.theta)).toBe(true);
      expect(s.iq).toBeGreaterThanOrEqual(55);
      expect(s.iq).toBeLessThanOrEqual(145);
      expect(s.ci90[0]).toBeLessThanOrEqual(s.iq);
      expect(s.ci90[1]).toBeGreaterThanOrEqual(s.iq);
    }
  });

  it("contestar todo al azar no da un CI medio", () => {
    let sum = 0;
    for (let rep = 0; rep < 30; rep++) {
      let now = 0;
      let s = createSession("s", `azar-${rep}`, 0);
      for (let i = 0; i < STEPS.length; i++) {
        s = serve(s, now, mars).state;
        const cur = s.current!;
        now += 3000;
        s = answer(s, { step: cur.step, choice: (rep + i) % cur.nOptions, rtMs: 3000 }, now).state;
      }
      sum += computeResult(s, now).score.iq;
    }
    expect(sum / 30).toBeLessThan(88);
  });
});

describe("compromiso criptográfico", () => {
  it("el JSON canónico no depende del orden de las claves", () => {
    expect(canonicalJson({ b: 1, a: [2, { d: 3, c: 4 }] })).toBe(canonicalJson({ a: [2, { c: 4, d: 3 }], b: 1 }));
  });

  it("cambiar el CI cambia el hash", async () => {
    let now = 0;
    let s = createSession("s", "h", 0);
    for (let i = 0; i < STEPS.length; i++) {
      s = serve(s, now, mars).state;
      now += 3000;
      s = answer(s, { step: s.current!.step, choice: 0, rtMs: 3000 }, now).state;
    }
    const claim = claimOf(computeResult(s, now));
    expect(await commitmentOf(claim, "aa")).not.toBe(await commitmentOf({ ...claim, iq: claim.iq + 1 }, "aa"));
  });
});

describe("registro anti-repetición", () => {
  it("memoria: una clave solo se reclama una vez hasta que caduca", async () => {
    const { MemoryLedger } = await import("@/lib/server/step-ledger");
    const l = new MemoryLedger();
    expect(await l.claim("k", 1000, 0)).toBe(true);
    expect(await l.claim("k", 1000, 500)).toBe(false);
    expect(await l.claim("k", 1000, 1001)).toBe(true);
  });

  it("Upstash: envía SET NX PX y respeta la respuesta de Redis", async () => {
    const { UpstashLedger } = await import("@/lib/server/step-ledger");
    const calls: unknown[] = [];
    let first = true;
    const fakeFetch = (async (_url: string, init: RequestInit) => {
      calls.push(JSON.parse(String(init.body)));
      const result = first ? "OK" : null;
      first = false;
      return new Response(JSON.stringify({ result }), { status: 200 });
    }) as unknown as typeof fetch;
    const l = new UpstashLedger("https://redis.example", "tok", fakeFetch);
    expect(await l.claim("s:answer:3", 5000)).toBe(true);
    expect(await l.claim("s:answer:3", 5000)).toBe(false);
    expect(calls[0]).toEqual(["SET", "testintelig:step:s:answer:3", "1", "NX", "PX", "5000"]);
  });

  it("Upstash: si Redis falla, no deja pasar (falla cerrado)", async () => {
    const { UpstashLedger } = await import("@/lib/server/step-ledger");
    const l = new UpstashLedger("https://redis.example", "tok", (async () => new Response("", { status: 500 })) as unknown as typeof fetch);
    await expect(l.claim("x", 1)).rejects.toThrow();
  });
});
