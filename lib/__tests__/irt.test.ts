import { eap, information, probability } from "@/lib/irt/model";
import { normalCdf, toIq } from "@/lib/irt/score";

describe("3PL model", () => {
  it("P(θ=b) = c + (1−c)/2", () => {
    expect(probability({ a: 1.3, b: 0.4, c: 0.25 }, 0.4)).toBeCloseTo(0.625, 10);
  });
  it("information peaks near b (slightly above when c > 0)", () => {
    const item = { a: 1.5, b: 0, c: 0.25 };
    const grid = Array.from({ length: 401 }, (_, i) => -4 + i * 0.02);
    const best = grid.reduce((m, t) => (information(item, t) > information(item, m) ? t : m));
    expect(best).toBeGreaterThan(0);
    expect(best).toBeLessThan(0.5);
  });
});

describe("EAP", () => {
  it("with no responses returns the N(0,1) prior", () => {
    const e = eap([]);
    expect(e.theta).toBeCloseTo(0, 3);
    expect(e.se).toBeCloseTo(1, 2);
  });
  it("more correct answers give higher θ and SE drops with more items", () => {
    const items = Array.from({ length: 30 }, (_, i) => ({ a: 1.2, b: -2 + (i * 4) / 29, c: 0.2 }));
    const low = eap(items.map((p, i) => ({ ...p, u: (i < 8 ? 1 : 0) as 0 | 1 })));
    const high = eap(items.map((p, i) => ({ ...p, u: (i < 24 ? 1 : 0) as 0 | 1 })));
    expect(high.theta).toBeGreaterThan(low.theta + 1);
    expect(high.se).toBeLessThan(0.6);
  });
  it("recovers true θ in simulation (small bias)", () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const items = Array.from({ length: 40 }, (_, i) => ({ a: 1.3, b: -2.5 + (i * 5) / 39, c: 0.2 }));
    for (const truth of [-1.5, 0, 1.5]) {
      let sum = 0;
      for (let rep = 0; rep < 60; rep++)
        sum += eap(items.map((p) => ({ ...p, u: (rnd() < probability(p, truth) ? 1 : 0) as 0 | 1 }))).theta;
      expect(Math.abs(sum / 60 - truth)).toBeLessThan(0.3);
    }
  });
});

describe("IQ conversion", () => {
  it("Φ is correct at known points", () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalCdf(1.6448536)).toBeCloseTo(0.95, 5);
    expect(normalCdf(-1)).toBeCloseTo(0.158655, 5);
  });
  it("IQ = 100 + 15θ with CI90 = ±1.645·15·SE", () => {
    const s = toIq({ theta: 1, se: 0.3 });
    expect(s.iq).toBe(115);
    expect(s.ci90).toEqual([Math.round(115 - 7.4022), Math.round(115 + 7.4022)]);
    expect(s.percentile).toBeCloseTo(84.1, 1);
  });
  it("recorta a [55, 145]", () => {
    const s = toIq({ theta: 4, se: 0.8 });
    expect(s.iq).toBe(145);
    expect(s.ci90[1]).toBe(145);
    expect(s.clamped).toBe(true);
  });
});
