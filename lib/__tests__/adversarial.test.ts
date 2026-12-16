/**
 * Adversarial tests: they try to break the test or cheat the way a malicious user
 * would. If one fails, fix the code, not the test.
 */
import { canonical, generateRotationWithShapes, allCubesVisible, type Vec3 } from "@/lib/items/rotation";
import { generateSeries, SPANISH_ALPHABET } from "@/lib/items/series";
import { answer, createSession, serve, SessionError } from "@/lib/assessment/engine";
import { computeResult } from "@/lib/assessment/result";
import { STEPS, SESSION_TTL_MS, TIME_GRACE_MS } from "@/lib/assessment/plan";
import { eap } from "@/lib/irt/model";
import { toIq } from "@/lib/irt/score";
import { canonicalJson, claimOf, commitmentOf } from "@/lib/attestation/commitment";
import { MARS_PRACTICE_COUNT, marsPractice, marsTemplateOf, selectMarsItem } from "@/lib/server/mars";

const mars = { select: selectMarsItem, practice: marsPractice, practiceCount: MARS_PRACTICE_COUNT, templateOf: marsTemplateOf };

beforeAll(() => {
  process.env.SESSION_SECRET = "test-secret";
});

// ---------- Servicio HTTP: tokens y repeticiones ----------

describe("session tokens", () => {
  it("rejects a tampered token (one byte changed)", async () => {
    const { startTest, nextItem } = await import("@/lib/server/test-service");
    const { token } = startTest(0);
    const bytes = Buffer.from(token, "base64url");
    bytes[bytes.length - 1] ^= 1;
    await expect(nextItem(bytes.toString("base64url"), 1)).rejects.toThrow(SessionError);
  });

  it("rejects garbage, empty tokens, non-strings and huge tokens", async () => {
    const { nextItem } = await import("@/lib/server/test-service");
    for (const bad of ["", "abc", null, undefined, 42, {}, "x".repeat(100_000)])
      await expect(nextItem(bad, 1)).rejects.toThrow(SessionError);
  });

  it("rejects a token sealed with another key", async () => {
    const { startTest, nextItem } = await import("@/lib/server/test-service");
    const { token } = startTest(0);
    process.env.SESSION_SECRET = "otra-clave";
    try {
      await expect(nextItem(token, 1)).rejects.toThrow(SessionError);
    } finally {
      process.env.SESSION_SECRET = "test-secret";
    }
  });

  it("rejects the result token as a session token", async () => {
    const { seal } = await import("@/lib/server/seal");
    const { nextItem } = await import("@/lib/server/test-service");
    const forged = seal("result/v1", createSession("s", "x", 0));
    await expect(nextItem(forged, 1)).rejects.toThrow(SessionError);
  });

  it("does not allow answering the same item twice by reusing an old token", async () => {
    const { startTest, nextItem, submitAnswer } = await import("@/lib/server/test-service");
    const t0 = startTest(0).token;
    const { token, item } = await nextItem(t0, 1);
    await submitAnswer(token, { step: item.step, choice: 0, rtMs: 3000 }, 3000);
    await expect(submitAnswer(token, { step: item.step, choice: 1, rtMs: 3000 }, 3500)).rejects.toThrow(SessionError);
  });

  it("does not serve a different item for the same step with the same token", async () => {
    const { startTest, nextItem } = await import("@/lib/server/test-service");
    const t0 = startTest(0).token;
    await nextItem(t0, 1);
    await expect(nextItem(t0, 2)).rejects.toThrow(SessionError);
  });

  it("does not let the final result act as an oracle by trying options on the last item", async () => {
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

describe("engine: hostile input", () => {
  const fresh = () => serve(createSession("s", "seed", 0), 0, mars).state;

  it("rejects fractional, negative, NaN or out-of-range choices", () => {
    const s = fresh();
    for (const choice of [1.5, -1, Number.NaN, Infinity, 4, 99])
      expect(() => answer(s, { step: 0, choice, rtMs: 3000 }, 3000)).toThrow(SessionError);
  });

  it("cannot inflate response time to dodge the rapid-guess filter", () => {
    const s = fresh();
    const out = answer(s, { step: 0, choice: 0, rtMs: 60_000 }, 500);
    expect(out.state.responses[0].rtMs).toBe(500);
  });

  it("a negative or non-numeric time breaks nothing", () => {
    const s = fresh();
    expect(answer(s, { step: 0, choice: 0, rtMs: -5 }, 3000).state.responses[0].rtMs).toBe(0);
    expect(answer(s, { step: 0, choice: 0, rtMs: Number.NaN }, 3000).state.responses[0].rtMs).toBe(0);
  });

  it("exactly at limit + grace still counts; one millisecond later does not", () => {
    const s = fresh();
    const cur = s.current!;
    const atLimit = answer(s, { step: 0, choice: cur.key, rtMs: 1 }, cur.limitMs + TIME_GRACE_MS);
    const late = answer(s, { step: 0, choice: cur.key, rtMs: 1 }, cur.limitMs + TIME_GRACE_MS + 1);
    expect(atLimit.state.responses[0].correct).toBe(true);
    expect(late.state.responses[0].correct).toBe(false);
  });

  it("cannot request a new item without answering the current one, nor answer without an item", () => {
    const s = fresh();
    expect(() => serve(s, 1, mars)).toThrow(SessionError);
    const answered = answer(s, { step: 0, choice: 0, rtMs: 3000 }, 3000).state;
    expect(() => answer(answered, { step: 1, choice: 0, rtMs: 3000 }, 4000)).toThrow(SessionError);
  });

  it("an expired session serves no more items", () => {
    expect(() => serve(createSession("s", "x", 0), SESSION_TTL_MS + 1, mars)).toThrow(SessionError);
  });

  it("practice items do not change the score", () => {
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

  it("what the client receives has no answer key or item parameters", () => {
    const { item } = serve(createSession("s", "x", 0), 0, mars);
    const json = JSON.stringify(item);
    expect(json).not.toMatch(/"key"|"a":|"b":|"c":|mars:|template/);
  });

  it("the position of the correct answer is not predictable", () => {
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 400; i++) {
      const s = serve(createSession("s", `seed-${i}`, 0), 0, mars).state;
      // step 0 = matrix practice; advance to the first scored item
      let st = answer(s, { step: 0, choice: 0, rtMs: 3000 }, 3000).state;
      st = serve(st, 3000, mars).state;
      st = answer(st, { step: 1, choice: 0, rtMs: 3000 }, 6000).state;
      st = serve(st, 6000, mars).state;
      counts[st.current!.key]++;
    }
    for (const c of counts) expect(c).toBeGreaterThan(60);
  });
});

// ---------- Items: ambiguity and correctness ----------

/** Simple alternative rules a reasonable person could see in the series. */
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
    // two interleaved series, each arithmetic
    const even = t.filter((_, i) => i % 2 === 0), odd = t.filter((_, i) => i % 2 === 1);
    const ar = (s: number[]) => s.length >= 2 && s.slice(1).every((x, i) => x - s[i] === s[1] - s[0]);
    if (ar(even) && ar(odd)) {
      const s = n % 2 === 0 ? even : odd;
      out.push(s[s.length - 1] + (s[1] - s[0]));
    }
  }
  return out;
}

describe("series: no two defensible answers", () => {
  for (const letters of [false, true])
    it(`${letters ? "letters" : "numbers"}: no simple alternative rule leads to a distractor`, () => {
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
              problems.push(`${item.features.rule}: ${item.view.terms.join(",")} → ${item.view.options[item.key]} but also ${alt}`);
        }
      expect(problems.slice(0, 5)).toEqual([]);
    });

  it("the correct answer follows the simple rule when the series has one", () => {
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

describe("rotation: independent geometric check", () => {
  it("the correct option is the same figure and no distractor is", () => {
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

  it("a cube fully hidden by others is detected", () => {
    // 2×2×2 block with an extra cube right behind it (side away from the viewer)
    const block: Vec3[] = [];
    for (const x of [1, 2]) for (const y of [1, 2]) for (const z of [1, 2]) block.push([x, y, z]);
    expect(allCubesVisible([[0, 0, 0], ...block])).toBe(false); // hidden behind
    // A cube whose only visible face (the top) is covered by a cube above: nothing of it shows
    expect(allCubesVisible([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1]])).toBe(false);
    // A flat row and a flat L: every cube is visible
    expect(allCubesVisible([[0, 0, 0], [1, 0, 0], [2, 0, 0]])).toBe(true);
    expect(allCubesVisible([[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 2, 0]])).toBe(true);
  });
});

// ---------- Scoring and commitment ----------

describe("scoring at the extremes", () => {
  it("all correct or all wrong on very hard/easy items gives finite, clamped values", () => {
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

  it("answering everything at random does not give an average IQ", () => {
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

describe("cryptographic commitment", () => {
  it("canonical JSON does not depend on key order", () => {
    expect(canonicalJson({ b: 1, a: [2, { d: 3, c: 4 }] })).toBe(canonicalJson({ a: [2, { c: 4, d: 3 }], b: 1 }));
  });

  it("changing the IQ changes the hash", async () => {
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

describe("anti-replay ledger", () => {
  it("memory: a key can be claimed only once until it expires", async () => {
    const { MemoryLedger } = await import("@/lib/server/step-ledger");
    const l = new MemoryLedger();
    expect(await l.claim("k", 1000, 0)).toBe(true);
    expect(await l.claim("k", 1000, 500)).toBe(false);
    expect(await l.claim("k", 1000, 1001)).toBe(true);
  });

  it("Upstash: sends SET NX PX and honors the Redis reply", async () => {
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

  it("Upstash: if Redis fails, nothing gets through (fails closed)", async () => {
    const { UpstashLedger } = await import("@/lib/server/step-ledger");
    const l = new UpstashLedger("https://redis.example", "tok", (async () => new Response("", { status: 500 })) as unknown as typeof fetch);
    await expect(l.claim("x", 1)).rejects.toThrow();
  });
});
