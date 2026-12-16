import type { ItemParams } from "../irt/model";

export type BlockId = "matrices" | "series" | "rotation" | "verbal";

/** Projected 2D polygon; shade 0 = top face, 1 = left, 2 = right. */
export interface Face {
  points: [number, number][];
  shade: 0 | 1 | 2;
}

export interface Drawing {
  faces: Face[];
  viewBox: [number, number, number, number];
}

/** What the client sees: never includes the correct answer. */
export type ItemView =
  | { kind: "matrix"; matrix: string; options: string[] }
  | { kind: "series"; terms: string[]; options: string[] }
  | { kind: "rotation"; reference: Drawing; options: Drawing[] }
  | { kind: "verbal"; instruction: string; stem: string; options: string[] };

export interface GeneratedItem {
  /** Stable, reproducible item id. */
  id: string;
  block: BlockId;
  view: ItemView;
  /** Index of the correct option in view.options. */
  key: number;
  params: ItemParams;
  /** Difficulty features (calibration phase 0). */
  features: Record<string, number | string>;
}

/** Assumed discrimination for uncalibrated in-house items (conservative). */
export const UNCALIBRATED_A = 0.8;
