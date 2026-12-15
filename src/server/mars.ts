import "server-only";
import bank from "./data/mars-bank.json";
import { createRng, pick, shuffle, type Rng } from "@/lib/rng";
import { information } from "@/lib/irt/model";
import type { GeneratedItem } from "@/lib/items/types";

/**
 * Banco MaRs-IB (Chierchia et al. 2019) con parámetros 3PL de Zorowitz et al. (2023).
 * Solo vive en el servidor: el manifiesto dice qué imagen es la respuesta correcta.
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
  options: string[]; // options[0] es la correcta
}

export const MARS_ITEMS: MarsItem[] = bank.items;
const TRAINING = bank.training;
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
 * Selección adaptativa: máxima información en θ actual, al azar entre los 5 mejores
 * (randomesque) y sin repetir plantilla en la sesión.
 */
export function selectMarsItem(theta: number, usedTemplates: readonly number[], seed: string): GeneratedItem {
  const rng = createRng(`mars:${seed}`);
  const candidates = MARS_ITEMS.filter((i) => !usedTemplates.includes(i.template))
    .map((item) => ({ item, info: information(item, theta) }))
    .sort((x, y) => y.info - x.info);
  // Un solo clon por plantilla entre los mejores, para que el randomesque elija entre plantillas distintas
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
