import type { BlockId } from "../items/types";

/** Versión del test: forma parte del resultado y, en el paso 4, de la atestación on-chain. */
export const TEST_VERSION = "0.1.0";
/** Fase de calibración actual (ver especificación). Hasta la fase 2 no se certifica. */
export const CALIBRATION_PHASE = 0;

export interface BlockPlan {
  id: BlockId;
  title: string;
  description: string;
  practice: number;
  /** Nivel de dificultad (1–5) de cada ítem puntuable; en matrices es adaptativo. */
  levels: number[];
  limitSec: number;
  adaptive?: boolean;
  /** Posiciones (0-based) del bloque de series que son de letras. */
  letterPositions?: number[];
}

export const PLAN: BlockPlan[] = [
  {
    id: "matrices",
    title: "Matrices",
    description: "Cada matriz sigue unas reglas. Elige la pieza que completa la casilla vacía.",
    practice: 2,
    levels: Array(15).fill(0),
    limitSec: 30,
    adaptive: true,
  },
  {
    id: "series",
    title: "Series numéricas y de letras",
    description: "Descubre la regla de la serie y elige el término que va a continuación. Las letras siguen el alfabeto español (con Ñ).",
    practice: 2,
    levels: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
    limitSec: 60,
    letterPositions: [1, 3, 6, 8],
  },
  {
    id: "rotation",
    title: "Rotación 3D",
    description: "Elige la figura que es la misma que la de referencia, solo que girada. Ojo: algunas son su imagen en el espejo.",
    practice: 2,
    levels: [1, 2, 2, 3, 3, 4, 4, 5],
    limitSec: 45,
  },
  {
    id: "verbal",
    title: "Razonamiento verbal",
    description: "Analogías, intrusos y deducciones en español. Elige la mejor respuesta.",
    practice: 2,
    levels: [1, 2, 2, 3, 4, 4, 5],
    limitSec: 45,
  },
];

export interface StepInfo {
  step: number;
  block: BlockPlan;
  blockIndex: number;
  practice: boolean;
  /** Índice dentro de la parte (práctica o puntuable) del bloque. */
  index: number;
}

export const STEPS: StepInfo[] = PLAN.flatMap((block, blockIndex) => [
  ...Array.from({ length: block.practice }, (_, index) => ({ block, blockIndex, practice: true, index })),
  ...block.levels.map((_, index) => ({ block, blockIndex, practice: false, index })),
]).map((s, step) => ({ ...s, step }));

export const SCORED_ITEMS = PLAN.reduce((n, b) => n + b.levels.length, 0);

/** Tolerancia de red sobre el tiempo límite de cada ítem. */
export const TIME_GRACE_MS = 4000;
/** Por debajo de esto, una respuesta se marca como adivinanza rápida. */
export const RAPID_GUESS_MS = 2000;
export const MAX_RAPID_GUESS_RATIO = 0.2;
/** Duración máxima de una sesión. */
export const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
