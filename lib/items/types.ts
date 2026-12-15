import type { ItemParams } from "../irt/model";

export type BlockId = "matrices" | "series" | "rotation" | "verbal";

/** Polígono 2D ya proyectado; shade 0 = cara superior, 1 = izquierda, 2 = derecha. */
export interface Face {
  points: [number, number][];
  shade: 0 | 1 | 2;
}

export interface Drawing {
  faces: Face[];
  viewBox: [number, number, number, number];
}

/** Lo que ve el cliente: nunca incluye la respuesta correcta. */
export type ItemView =
  | { kind: "matrix"; matrix: string; options: string[] }
  | { kind: "series"; terms: string[]; options: string[] }
  | { kind: "rotation"; reference: Drawing; options: Drawing[] }
  | { kind: "verbal"; instruction: string; stem: string; options: string[] };

export interface GeneratedItem {
  /** Identificador estable y reproducible del ítem. */
  id: string;
  block: BlockId;
  view: ItemView;
  /** Índice de la opción correcta dentro de view.options. */
  key: number;
  params: ItemParams;
  /** Rasgos de dificultad (fase 0 de calibración). */
  features: Record<string, number | string>;
}

/** Discriminación supuesta para ítems propios aún sin calibrar (conservadora). */
export const UNCALIBRATED_A = 0.8;
