import { createRng, pick, randInt, shuffle, type Rng } from "../rng";
import { UNCALIBRATED_A, type Drawing, type Face, type GeneratedItem } from "./types";

/**
 * Generador de ítems de rotación mental 3D (estilo Shepard-Metzler).
 * Figura de cubos encadenados; hay que reconocer cuál de las opciones es la misma
 * figura girada. Los distractores son la imagen especular (girada) y figuras parecidas.
 */
export type Vec3 = [number, number, number];
type Mat3 = [Vec3, Vec3, Vec3];

const N_OPTIONS = 6;

// ---------- Geometría ----------

const mul = (m: Mat3, v: Vec3): Vec3 => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];

const matMul = (a: Mat3, b: Mat3): Mat3 =>
  [0, 1, 2].map((i) => [0, 1, 2].map((j) => a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j])) as Mat3;

const det = (m: Mat3) =>
  m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
  m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
  m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

const trace = (m: Mat3) => m[0][0] + m[1][1] + m[2][2];

/** Las 24 rotaciones del cubo: matrices de permutación con signo y determinante +1. */
export const ROTATIONS: Mat3[] = (() => {
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const out: Mat3[] = [];
  for (const p of perms)
    for (let s = 0; s < 8; s++) {
      const m = [0, 1, 2].map((i) => {
        const row: Vec3 = [0, 0, 0];
        row[p[i]] = s & (1 << i) ? -1 : 1;
        return row;
      }) as Mat3;
      if (det(m) === 1) out.push(m);
    }
  return out;
})();

/** Ángulo de una rotación según su traza: 3→0°, 1→90°, −1→180°, 0→120°. */
export function rotationAngle(m: Mat3): 0 | 90 | 120 | 180 {
  const t = trace(m);
  return t === 3 ? 0 : t === 1 ? 90 : t === 0 ? 120 : 180;
}

export const transform = (shape: Vec3[], m: Mat3) => normalize(shape.map((v) => mul(m, v)));

function normalize(shape: Vec3[]): Vec3[] {
  const min = [0, 1, 2].map((k) => Math.min(...shape.map((v) => v[k])));
  return shape.map((v) => [v[0] - min[0], v[1] - min[1], v[2] - min[2]] as Vec3);
}

const keyOf = (shape: Vec3[]) =>
  shape
    .map((v) => v.join(","))
    .sort()
    .join(";");

/** Forma canónica invariante a rotaciones (y traslaciones). */
export function canonical(shape: Vec3[]): string {
  return ROTATIONS.map((r) => keyOf(transform(shape, r))).sort()[0];
}

export const mirror = (shape: Vec3[]) => normalize(shape.map(([x, y, z]) => [-x, y, z] as Vec3));

const DIRS: Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const has = (shape: Vec3[], v: Vec3) => shape.some((w) => w[0] === v[0] && w[1] === v[1] && w[2] === v[2]);

const is3D = (shape: Vec3[]) =>
  [0, 1, 2].every((k) => new Set(shape.map((v) => v[k])).size >= 2);

export const isChiral = (shape: Vec3[]) => canonical(shape) !== canonical(mirror(shape));

/** Cadena de n cubos en brazos rectos de 1–3 cubos con giros de 90°. */
function randomChain(rng: Rng, n: number): Vec3[] {
  const shape: Vec3[] = [[0, 0, 0]];
  let dir = pick(rng, DIRS);
  let guard = 0;
  while (shape.length < n && guard++ < 200) {
    const len = randInt(rng, 1, 3);
    for (let i = 0; i < len && shape.length < n; i++) {
      const next = add(shape[shape.length - 1], dir);
      if (has(shape, next)) break;
      shape.push(next);
    }
    const perpendicular = DIRS.filter((d) => d[0] * dir[0] + d[1] * dir[1] + d[2] * dir[2] === 0);
    dir = pick(rng, perpendicular);
  }
  return normalize(shape);
}

function chiralShape(rng: Rng, n: number): Vec3[] {
  for (let i = 0; i < 500; i++) {
    const s = randomChain(rng, n);
    if (s.length === n && is3D(s) && isChiral(s)) return s;
  }
  throw new Error("no se pudo generar una figura quiral");
}

function connected(shape: Vec3[]): boolean {
  if (!shape.length) return true;
  const seen = new Set([shape[0].join(",")]);
  const stack = [shape[0]];
  while (stack.length) {
    const v = stack.pop()!;
    for (const d of DIRS) {
      const w = add(v, d);
      if (has(shape, w) && !seen.has(w.join(","))) {
        seen.add(w.join(","));
        stack.push(w);
      }
    }
  }
  return seen.size === shape.length;
}

/** Figura parecida: mueve un cubo a otra posición adyacente manteniendo la figura conectada. */
function perturb(rng: Rng, shape: Vec3[]): Vec3[] | null {
  const movable = shape.filter((v) => connected(shape.filter((w) => w !== v)));
  if (!movable.length) return null;
  const removed = pick(rng, movable);
  const rest = shape.filter((v) => v !== removed);
  const spots: Vec3[] = [];
  for (const v of rest) for (const d of DIRS) {
    const w = add(v, d);
    if (!has(rest, w) && !(w[0] === removed[0] && w[1] === removed[1] && w[2] === removed[2])) spots.push(w);
  }
  if (!spots.length) return null;
  return normalize([...rest, pick(rng, spots)]);
}

// ---------- Proyección y dibujo ----------

const UX: [number, number] = [0.95, 0.35];
const UY: [number, number] = [-0.7, 0.45];
const UZ: [number, number] = [0, -1];
/** Dirección de visión (núcleo de la proyección): caras visibles +x, +y, +z. */
const VIEW: Vec3 = [0.7, 0.95, 0.6725];

const project = ([x, y, z]: Vec3): [number, number] => [
  Math.round((x * UX[0] + y * UY[0] + z * UZ[0]) * 100) / 100,
  Math.round((x * UX[1] + y * UY[1] + z * UZ[1]) * 100) / 100,
];

export function draw(shape: Vec3[]): Drawing {
  const sorted = shape
    .slice()
    .sort((a, b) => a[0] * VIEW[0] + a[1] * VIEW[1] + a[2] * VIEW[2] - (b[0] * VIEW[0] + b[1] * VIEW[1] + b[2] * VIEW[2]));
  const faces: Face[] = [];
  for (const [x, y, z] of sorted) {
    if (!has(shape, [x, y, z + 1]))
      faces.push({ shade: 0, points: ([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]] as Vec3[]).map(project) });
    if (!has(shape, [x, y + 1, z]))
      faces.push({ shade: 1, points: ([[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]] as Vec3[]).map(project) });
    if (!has(shape, [x + 1, y, z]))
      faces.push({ shade: 2, points: ([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]] as Vec3[]).map(project) });
  }
  const xs = faces.flatMap((f) => f.points.map((p) => p[0]));
  const ys = faces.flatMap((f) => f.points.map((p) => p[1]));
  const pad = 0.3;
  const minX = Math.min(...xs) - pad, minY = Math.min(...ys) - pad;
  const w = Math.max(...xs) - minX + pad, h = Math.max(...ys) - minY + pad;
  const size = Math.round(Math.max(w, h) * 100) / 100;
  // Centrado en un cuadro para que todas las opciones tengan la misma escala relativa
  return {
    faces,
    viewBox: [Math.round((minX - (size - w) / 2) * 100) / 100, Math.round((minY - (size - h) / 2) * 100) / 100, size, size],
  };
}

const inside = (pt: [number, number], poly: [number, number][]) => {
  // Polígonos convexos: el punto está dentro si queda del mismo lado de todas las aristas
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
    const cross = (x2 - x1) * (pt[1] - y1) - (y2 - y1) * (pt[0] - x1);
    if (Math.abs(cross) < 1e-9) continue;
    if (sign === 0) sign = Math.sign(cross);
    else if (Math.sign(cross) !== sign) return false;
  }
  return true;
};

/**
 * ¿Se ve bien cada cubo? Muestrea puntos de sus caras visibles y comprueba si los
 * tapan cubos más cercanos. Evita orientaciones ambiguas con cubos ocultos.
 */
export function allCubesVisible(shape: Vec3[], minFraction = 0.25): boolean {
  const depth = (v: Vec3) => v[0] * VIEW[0] + v[1] * VIEW[1] + v[2] * VIEW[2];
  const sorted = shape.slice().sort((a, b) => depth(a) - depth(b));
  const facesOf = sorted.map((c) => draw([c]).faces.map((f) => f.points));
  // Caras realmente dibujadas (sin las que tocan a un vecino)
  const drawnOf = sorted.map((c) => {
    const [x, y, z] = c;
    const out: [number, number][][] = [];
    if (!has(shape, [x, y, z + 1])) out.push(([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]] as Vec3[]).map(project));
    if (!has(shape, [x, y + 1, z])) out.push(([[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]] as Vec3[]).map(project));
    if (!has(shape, [x + 1, y, z])) out.push(([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]] as Vec3[]).map(project));
    return out;
  });
  return sorted.every((_, i) => {
    const occluders = facesOf.slice(i + 1).flat();
    let total = 0, visible = 0;
    for (const face of drawnOf[i]) {
      const cx = face.reduce((s, p) => s + p[0], 0) / 4, cy = face.reduce((s, p) => s + p[1], 0) / 4;
      const samples: [number, number][] = [[cx, cy], ...face.map(([x, y]) => [cx + 0.7 * (x - cx), cy + 0.7 * (y - cy)] as [number, number])];
      for (const pt of samples) {
        total++;
        if (!occluders.some((poly) => inside(pt, poly))) visible++;
      }
    }
    return total > 0 && visible / total >= minFraction;
  });
}

/** Misma escala para todas las figuras de un ítem: un cubo mide lo mismo en todas. */
function sameScale(drawings: Drawing[]): Drawing[] {
  const size = Math.max(...drawings.map((d) => d.viewBox[2]));
  return drawings.map((d) => {
    const [x, y, s] = d.viewBox;
    const r = (n: number) => Math.round(n * 100) / 100;
    return { ...d, viewBox: [r(x - (size - s) / 2), r(y - (size - s) / 2), size, size] };
  });
}

// ---------- Ítem ----------

interface LevelSpec {
  cubes: number;
  angles: (90 | 120 | 180)[];
  mirrors: number; // nº de distractores especulares
}

export const ROTATION_LEVELS: Record<number, LevelSpec> = {
  1: { cubes: 4, angles: [90], mirrors: 1 },
  2: { cubes: 5, angles: [90], mirrors: 2 },
  3: { cubes: 5, angles: [180], mirrors: 2 },
  4: { cubes: 6, angles: [120], mirrors: 3 },
  5: { cubes: 7, angles: [120, 180], mirrors: 3 },
};

export function rotationPriorDifficulty(level: number) {
  return Math.round((-2.0 + 0.75 * level) * 100) / 100;
}

export function generateRotation(opts: { seed: string; level: number }): GeneratedItem {
  return generateRotationWithShapes(opts).item;
}

/** Igual que generateRotation, pero devuelve también las figuras 3D (para auditoría y pruebas). */
export function generateRotationWithShapes({ seed, level }: { seed: string; level: number }): {
  item: GeneratedItem;
  reference: Vec3[];
  options: Vec3[][];
} {
  const rng = createRng(`rotation:${seed}`);
  const spec = ROTATION_LEVELS[level] ?? ROTATION_LEVELS[3];
  // Si una figura no admite orientaciones bien visibles, se prueba con otra (determinista)
  for (let attempt = 0; attempt < 50; attempt++) {
    const item = tryGenerate(rng, spec, level, seed);
    if (item) return item;
  }
  throw new Error("no se pudo generar el ítem de rotación");
}

function tryGenerate(rng: Rng, spec: LevelSpec, level: number, seed: string): { item: GeneratedItem; reference: Vec3[]; options: Vec3[][] } | null {
  const base = chiralShape(rng, spec.cubes);
  const mirrored = mirror(base);
  const forbidden = new Set([canonical(base), canonical(mirrored)]);

  const similar: Vec3[][] = [];
  for (let i = 0; similar.length < N_OPTIONS - 1 - spec.mirrors && i < 2000; i++) {
    // Se parte de la figura o de un distractor ya aceptado, para tener variedad
    const from = i % 3 === 0 || !similar.length ? (i % 2 === 0 ? base : mirrored) : pick(rng, similar);
    const p = perturb(rng, from);
    if (!p) continue;
    const c = canonical(p);
    if (forbidden.has(c)) continue;
    forbidden.add(c);
    similar.push(p);
  }
  if (similar.length < N_OPTIONS - 1 - spec.mirrors) return null;

  const visibleRotations = ROTATIONS.filter((r) => allCubesVisible(transform(base, r)));
  if (!visibleRotations.length) return null;
  const refRot = pick(rng, visibleRotations);
  const angle = pick(rng, spec.angles);
  // Cada opción aparece con un giro del mismo tipo respecto a la referencia: el ángulo no delata la respuesta
  const orient = () => matMul(pick(rng, ROTATIONS.filter((r) => rotationAngle(r) === angle)), refRot);

  // Ninguna opción puede verse idéntica a otra (dos especulares con el mismo giro, por ejemplo)
  const seen = new Set<string>();
  const place = (shape: Vec3[]) => {
    for (let i = 0; i < 100; i++) {
      const t = transform(shape, orient());
      const k = keyOf(t);
      if (!seen.has(k) && allCubesVisible(t)) {
        seen.add(k);
        return t;
      }
    }
    return null;
  };
  const placed = [base, ...Array.from({ length: spec.mirrors }, () => mirrored), ...similar].map(place);
  if (placed.some((p) => p === null)) return null;
  const [correct, ...distractors] = placed as Vec3[][];
  const order = shuffle(rng, [0, 1, 2, 3, 4, 5]);
  const all = [correct, ...distractors];
  const options = order.map((i) => all[i]);
  const reference = transform(base, refRot);
  const [refDrawing, ...optionDrawings] = sameScale([draw(reference), ...options.map(draw)]);
  const item: GeneratedItem = {
    id: `rotation:${seed}`,
    block: "rotation",
    view: { kind: "rotation", reference: refDrawing, options: optionDrawings },
    key: order.indexOf(0),
    params: { a: UNCALIBRATED_A, b: rotationPriorDifficulty(level), c: 1 / N_OPTIONS },
    features: { level, cubes: spec.cubes, angle, mirrors: spec.mirrors },
  };
  return { item, reference, options };
}
