import { createRng, pick, randInt, shuffle, type Rng } from "../rng";
import { UNCALIBRATED_A, type GeneratedItem } from "./types";

/**
 * Generador de series numéricas y de letras.
 * Niveles 1–5: cuantas más reglas combina la serie, más difícil (fase 0: b a priori).
 */
export const SPANISH_ALPHABET = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
const N_OPTIONS = 6;

interface Rule {
  name: string;
  level: number;
  /** Devuelve los términos (el último es la respuesta) o null si no vale. */
  make: (rng: Rng) => number[] | null;
}

const NUMERIC_RULES: Rule[] = [
  { name: "suma", level: 1, make: (r) => arith(randInt(r, 1, 30), randInt(r, 2, 9), 6) },
  { name: "resta", level: 1, make: (r) => arith(randInt(r, 60, 99), -randInt(r, 3, 9), 6) },
  { name: "producto", level: 2, make: (r) => geom(randInt(r, 1, 5), pick(r, [2, 3]), 6) },
  {
    name: "diferencias-crecientes",
    level: 2,
    make: (r) => {
      const d0 = randInt(r, 1, 4), step = randInt(r, 1, 3);
      return build(randInt(r, 1, 20), 6, (prev, i) => prev + d0 + step * i);
    },
  },
  {
    name: "alternancia-suma-resta",
    level: 3,
    make: (r) => {
      const a = randInt(r, 4, 9), b = randInt(r, 1, a - 2);
      return build(randInt(r, 5, 30), 7, (prev, i) => (i % 2 === 0 ? prev + a : prev - b));
    },
  },
  {
    name: "alternancia-producto-suma",
    level: 3,
    make: (r) => {
      const m = 2, a = randInt(r, 1, 5);
      return build(randInt(r, 1, 4), 7, (prev, i) => (i % 2 === 0 ? prev * m : prev + a));
    },
  },
  {
    name: "fibonacci",
    level: 4,
    make: (r) => {
      const t = [randInt(r, 1, 5), randInt(r, 2, 8)];
      while (t.length < 7) t.push(t[t.length - 1] + t[t.length - 2]);
      return t;
    },
  },
  {
    name: "intercaladas",
    level: 4,
    make: (r) => {
      const a0 = randInt(r, 1, 10), da = randInt(r, 2, 6), b0 = randInt(r, 30, 60), db = -randInt(r, 2, 5);
      return Array.from({ length: 8 }, (_, i) => (i % 2 === 0 ? a0 + da * (i / 2) : b0 + db * ((i - 1) / 2)));
    },
  },
  {
    name: "cuadrados-mas-k",
    level: 4,
    make: (r) => {
      const n0 = randInt(r, 1, 4), k = randInt(r, -3, 5);
      return Array.from({ length: 6 }, (_, i) => (n0 + i) ** 2 + k);
    },
  },
  {
    name: "doble-menos-k",
    level: 5,
    make: (r) => {
      const k = randInt(r, 1, 4);
      return build(randInt(r, k + 2, k + 6), 6, (prev) => prev * 2 - k);
    },
  },
  {
    name: "diferencias-geometricas",
    level: 5,
    make: (r) => {
      const m = pick(r, [2, 3]), d0 = randInt(r, 1, 3);
      return build(randInt(r, 1, 15), 6, (prev, i) => prev + d0 * m ** i);
    },
  },
  {
    name: "producto-por-posicion",
    level: 5,
    make: (r) => build(randInt(r, 1, 3), 6, (prev, i) => prev * (i + 2)),
  },
];

const LETTER_RULES: Rule[] = [
  { name: "letras-salto", level: 1, make: (r) => arith(randInt(r, 0, 6), randInt(r, 1, 2), 6) },
  { name: "letras-salto-largo", level: 2, make: (r) => arith(randInt(r, 0, 4), randInt(r, 3, 4), 6) },
  { name: "letras-hacia-atras", level: 2, make: (r) => arith(randInt(r, 18, 26), -randInt(r, 2, 3), 6) },
  {
    name: "letras-salto-creciente",
    level: 3,
    make: (r) => build(randInt(r, 0, 3), 6, (prev, i) => prev + i + 1),
  },
  {
    name: "letras-intercaladas",
    level: 4,
    make: (r) => {
      const a0 = randInt(r, 0, 4), da = randInt(r, 1, 3), b0 = randInt(r, 20, 26), db = -randInt(r, 1, 3);
      return Array.from({ length: 8 }, (_, i) => (i % 2 === 0 ? a0 + da * (i / 2) : b0 + db * ((i - 1) / 2)));
    },
  },
  {
    name: "letras-alternancia",
    level: 5,
    make: (r) => {
      const a = randInt(r, 4, 6), b = randInt(r, 1, 3);
      return build(randInt(r, 0, 4), 7, (prev, i) => (i % 2 === 0 ? prev + a : prev - b));
    },
  },
];

function arith(start: number, d: number, n: number) {
  return Array.from({ length: n }, (_, i) => start + d * i);
}
function geom(start: number, m: number, n: number) {
  return Array.from({ length: n }, (_, i) => start * m ** i);
}
function build(start: number, n: number, next: (prev: number, i: number) => number) {
  const t = [start];
  for (let i = 0; t.length < n; i++) t.push(next(t[t.length - 1], i));
  return t;
}

/** b a priori: nivel 1 ≈ −1,6 … nivel 5 ≈ +1,6; las letras se consideran algo más difíciles. */
export function priorDifficulty(level: number, letters: boolean) {
  return Math.round((-2.4 + 0.8 * level + (letters ? 0.2 : 0)) * 100) / 100;
}

function numericDistractors(rng: Rng, terms: number[], answer: number): number[] {
  const last = terms[terms.length - 2];
  const prevDiff = last - terms[terms.length - 3];
  const candidates = [
    answer + 1, answer - 1, answer + 2, answer - 2,
    last + prevDiff, // continúa la última diferencia
    answer + prevDiff, answer - prevDiff,
    last * 2, answer + 10, answer - 10, Math.round(answer * 1.5), answer + 3,
  ];
  return uniqueDistractors(rng, candidates, answer, (x) => Number.isInteger(x) && x >= -99 && x <= 9999);
}

function uniqueDistractors(rng: Rng, candidates: number[], answer: number, ok: (x: number) => boolean) {
  const out: number[] = [];
  for (const c of shuffle(rng, candidates)) {
    if (c !== answer && ok(c) && !out.includes(c)) out.push(c);
    if (out.length === N_OPTIONS - 1) break;
  }
  let k = 4;
  while (out.length < N_OPTIONS - 1) {
    const c = answer + (rng() < 0.5 ? -k : k);
    if (c !== answer && ok(c) && !out.includes(c)) out.push(c);
    k++;
  }
  return out;
}

export interface SeriesOptions {
  seed: string;
  level: number; // 1–5
  letters: boolean;
}

export function generateSeries({ seed, level, letters }: SeriesOptions): GeneratedItem {
  const rng = createRng(`series:${seed}`);
  const pool = (letters ? LETTER_RULES : NUMERIC_RULES).filter((r) => r.level === level);
  const fallback = (letters ? LETTER_RULES : NUMERIC_RULES).filter((r) => r.level <= level);
  const candidates = pool.length ? pool : fallback;
  const L = SPANISH_ALPHABET.length;

  for (let attempt = 0; attempt < 50; attempt++) {
    const rule = pick(rng, candidates);
    const terms = rule.make(rng);
    if (!terms) continue;
    const answer = terms[terms.length - 1];
    const shown = terms.slice(0, -1);
    if (letters && terms.some((t) => t < 0 || t >= L)) continue;
    if (!letters && terms.some((t) => !Number.isInteger(t) || t < -99 || t > 9999)) continue;

    let options: string[];
    let key: number;
    if (letters) {
      const cands = [answer + 1, answer - 1, answer + 2, answer - 2, shown[shown.length - 1] + 1, answer + 3, answer - 3, answer + 4];
      const ds = uniqueDistractors(rng, cands, answer, (x) => x >= 0 && x < L);
      const all = shuffle(rng, [answer, ...ds]);
      key = all.indexOf(answer);
      options = all.map((i) => SPANISH_ALPHABET[i]);
      return {
        id: `series:${seed}`,
        block: "series",
        view: { kind: "series", terms: shown.map((i) => SPANISH_ALPHABET[i]), options },
        key,
        params: { a: UNCALIBRATED_A, b: priorDifficulty(rule.level, true), c: 1 / N_OPTIONS },
        features: { rule: rule.name, level: rule.level, letters: 1, length: shown.length },
      };
    }
    const all = shuffle(rng, [answer, ...numericDistractors(rng, terms, answer)]);
    key = all.indexOf(answer);
    options = all.map(String);
    return {
      id: `series:${seed}`,
      block: "series",
      view: { kind: "series", terms: shown.map(String), options },
      key,
      params: { a: UNCALIBRATED_A, b: priorDifficulty(rule.level, false), c: 1 / N_OPTIONS },
      features: { rule: rule.name, level: rule.level, letters: 0, length: shown.length },
    };
  }
  throw new Error("no se pudo generar la serie");
}
