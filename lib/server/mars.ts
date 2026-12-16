import "server-only";
import bank from "./data/mars-bank.json";
import { createRng, pick, shuffle, type Rng } from "@/lib/rng";
import { information } from "@/lib/irt/model";
import type { GeneratedItem } from "@/lib/items/types";

/**
 * MaRs-IB bank (Chierchia et al. 2019) with 3PL parameters from Zorowitz et al. (2023).
 * Server-only: the manifest says which image is the correct answer.
 */
interface MarsItem {
  id: number;
  template: number;
  shapeSet: number;
  distractor: string;
  nRules: number;
  nElements: number;
  a: number;
  b: number;
  c: number;
  matrix: string;
  options: string[]; // options[0] is the correct one
}

export const MARS_ITEMS: MarsItem[] = bank.items;
const TRAINING = bank.training;
export const MARS_PRACTICE_COUNT: number = TRAINING.length;
const RANDOMESQUE = 5;

const url = (file: string) => `/m/${file}`;

function present(item: MarsItem, rng: Rng): GeneratedItem {
  const order = shuffle(rng, [0, 1, 2, 3]);
  return {
    id: `mars:${item.id}`,
    block: "matrices",
    view: { kind: "matrix", matrix: url(item.matrix), options: order.map((i) => url(item.options[i])) },
    key: order.indexOf(0),
    params: { a: item.a, b: item.b, c: item.c },
    features: { template: item.template, shapeSet: item.shapeSet, distractor: item.distractor, nRules: item.nRules },
  };
}

/**
 * Adaptive selection: maximum information at the current θ, random among the top 5
 * (randomesque), never repeating a template within the session.
 */
export function selectMarsItem(theta: number, usedTemplates: readonly number[], seed: string): GeneratedItem {
  const rng = createRng(`mars:${seed}`);
  const candidates = MARS_ITEMS.filter((i) => !usedTemplates.includes(i.template))
    .map((item) => ({ item, info: information(item, theta) }))
    .sort((x, y) => y.info - x.info);
  // One clone per template among the best, so randomesque picks between different templates
  const top: MarsItem[] = [];
  for (const { item } of candidates) {
    if (!top.some((t) => t.template === item.template)) top.push(item);
    if (top.length === RANDOMESQUE) break;
  }
  return present(pick(rng, top), rng);
}

export function marsPractice(index: number, seed: string): GeneratedItem {
  const rng = createRng(`mars-practice:${seed}`);
  const t = TRAINING[index % TRAINING.length];
  const order = shuffle(rng, [0, 1, 2, 3]);
  return {
    id: `mars-practice:${t.id}`,
    block: "matrices",
    view: { kind: "matrix", matrix: url(t.matrix), options: order.map((i) => url(t.options[i])) },
    key: order.indexOf(0),
    params: { a: 1, b: -2, c: 0.25 },
    features: { practice: 1 },
  };
}

export const marsTemplateOf = (id: string) =>
  MARS_ITEMS.find((i) => `mars:${i.id}` === id)?.template;
