/** Parámetros de un ítem en el modelo logístico de 3 parámetros. */
export interface ItemParams {
  a: number; // discriminación
  b: number; // dificultad
  c: number; // azar (asíntota inferior)
}

export interface ScoredResponse extends ItemParams {
  u: 0 | 1; // 1 = acierto
}

/** P_i(θ) = c + (1 − c) / (1 + e^{−a(θ − b)}) */
export function probability({ a, b, c }: ItemParams, theta: number): number {
  return c + (1 - c) / (1 + Math.exp(-a * (theta - b)));
}

/** Información de Fisher del ítem 3PL en θ. */
export function information(item: ItemParams, theta: number): number {
  const p = probability(item, theta);
  const { a, c } = item;
  return (a * a * ((p - c) ** 2) * (1 - p)) / ((1 - c) ** 2 * p);
}

const GRID_MIN = -5;
const GRID_MAX = 5;
const GRID_N = 201;
const GRID = Array.from({ length: GRID_N }, (_, i) => GRID_MIN + (i * (GRID_MAX - GRID_MIN)) / (GRID_N - 1));

export interface Estimate {
  theta: number;
  se: number;
}

/**
 * Estimación EAP (media a posteriori) con prior normal N(μ, σ²) por cuadratura.
 * Devuelve θ y su error típico (desviación típica posterior).
 */
export function eap(responses: readonly ScoredResponse[], prior = { mean: 0, sd: 1 }): Estimate {
  const logPost = GRID.map((t) => {
    let lp = -0.5 * ((t - prior.mean) / prior.sd) ** 2;
    for (const r of responses) {
      const p = probability(r, t);
      lp += r.u === 1 ? Math.log(p) : Math.log(1 - p);
    }
    return lp;
  });
  const max = Math.max(...logPost);
  const w = logPost.map((lp) => Math.exp(lp - max));
  const sum = w.reduce((s, x) => s + x, 0);
  const theta = GRID.reduce((s, t, i) => s + t * w[i], 0) / sum;
  const variance = GRID.reduce((s, t, i) => s + (t - theta) ** 2 * w[i], 0) / sum;
  return { theta, se: Math.sqrt(variance) };
}
