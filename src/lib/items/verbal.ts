import { createRng, shuffle } from "../rng";
import { UNCALIBRATED_A, type GeneratedItem } from "./types";
import { VERBAL_BANK, VERBAL_INSTRUCTIONS, type VerbalSource } from "./verbal-bank";

const N_OPTIONS = 5;

export function verbalPriorDifficulty(level: number) {
  return Math.round((-2.2 + 0.8 * level) * 100) / 100;
}

/** Presenta un ítem del banco verbal con las opciones barajadas según la semilla. */
export function presentVerbal(source: VerbalSource, seed: string): GeneratedItem {
  const rng = createRng(`verbal:${source.id}:${seed}`);
  const order = shuffle(rng, [0, 1, 2, 3, 4]);
  return {
    id: `verbal:${source.id}`,
    block: "verbal",
    view: {
      kind: "verbal",
      instruction: VERBAL_INSTRUCTIONS[source.type],
      stem: source.stem,
      options: order.map((i) => source.options[i]),
    },
    key: order.indexOf(0),
    params: { a: UNCALIBRATED_A, b: verbalPriorDifficulty(source.level), c: 1 / N_OPTIONS },
    features: { type: source.type, level: source.level },
  };
}

export const verbalById = (id: string) => VERBAL_BANK.find((v) => v.id === id);
