import type { Estimate } from "./model";

export const IQ_MEAN = 100;
export const IQ_SD = 15;
export const IQ_MIN = 55;
export const IQ_MAX = 145;
const Z90 = 1.6448536;

/** Función de distribución normal estándar Φ(x) (Abramowitz-Stegun 7.1.26 sobre erf). */
export function normalCdf(x: number): number {
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-z * z);
  return x >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}

const clampIq = (x: number) => Math.min(IQ_MAX, Math.max(IQ_MIN, x));

export interface IqScore {
  theta: number;
  se: number;
  iq: number; // redondeado y recortado a [55, 145]
  ci90: [number, number];
  percentile: number; // 0–100, una cifra decimal
  clamped: boolean;
}

/** CI = 100 + 15·θ ; IC90 = CI ± 1,645 · 15 · SE(θ) */
export function toIq({ theta, se }: Estimate): IqScore {
  const raw = IQ_MEAN + IQ_SD * theta;
  const half = Z90 * IQ_SD * se;
  return {
    theta,
    se,
    iq: Math.round(clampIq(raw)),
    ci90: [Math.round(clampIq(raw - half)), Math.round(clampIq(raw + half))],
    percentile: Math.round(normalCdf(theta) * 1000) / 10,
    clamped: raw < IQ_MIN || raw > IQ_MAX,
  };
}
