import { describe, expect, it } from "vitest";
import { generateSeries } from "@/lib/items/series";
import { allCubesVisible, canonical, generateRotation, isChiral, mirror, ROTATIONS, rotationAngle } from "@/lib/items/rotation";
import { presentVerbal } from "@/lib/items/verbal";
import { VERBAL_BANK } from "@/lib/items/verbal-bank";

describe("series", () => {
  for (const letters of [false, true])
    for (let level = 1; level <= 5; level++)
      it(`${letters ? "letras" : "números"} nivel ${level}: 6 opciones distintas y una sola correcta`, () => {
        for (let i = 0; i < 200; i++) {
          const item = generateSeries({ seed: `t${level}-${i}`, level, letters });
          if (item.view.kind !== "series") throw new Error();
          expect(item.view.options).toHaveLength(6);
          expect(new Set(item.view.options).size).toBe(6);
          expect(item.key).toBeGreaterThanOrEqual(0);
          expect(item.view.terms.length).toBeGreaterThanOrEqual(5);
        }
      });
  it("es determinista con la misma semilla", () => {
    expect(generateSeries({ seed: "x", level: 3, letters: false })).toEqual(generateSeries({ seed: "x", level: 3, letters: false }));
  });
});

describe("rotación 3D", () => {
  it("hay 24 rotaciones con la distribución de ángulos correcta", () => {
    expect(ROTATIONS).toHaveLength(24);
    const count = (a: number) => ROTATIONS.filter((r) => rotationAngle(r) === a).length;
    expect([count(0), count(90), count(120), count(180)]).toEqual([1, 6, 8, 9]);
  });
  it("detecta un cubo tapado por otro", () => {
    // Dos cubos alineados con la dirección de visión: el de atrás queda casi oculto
    expect(allCubesVisible([[0, 0, 0], [1, 1, 1]] as [number, number, number][], 0.9)).toBe(false);
    expect(allCubesVisible([[0, 0, 0], [1, 0, 0]] as [number, number, number][])).toBe(true);
  });
  it("una figura quiral no coincide con su espejo", () => {
    const s: [number, number, number][] = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]];
    expect(isChiral(s)).toBe(true);
    expect(canonical(s)).not.toBe(canonical(mirror(s)));
  });
  for (let level = 1; level <= 5; level++)
    it(`nivel ${level}: 6 opciones, todas distintas a la vista`, () => {
      for (let i = 0; i < 40; i++) {
        const item = generateRotation({ seed: `r${level}-${i}`, level });
        if (item.view.kind !== "rotation") throw new Error();
        expect(item.view.options).toHaveLength(6);
        expect(new Set(item.view.options.map((d) => JSON.stringify(d.faces))).size).toBe(6);
      }
    });
});

describe("verbal", () => {
  it("todos los ítems tienen 5 opciones distintas", () => {
    for (const v of VERBAL_BANK) expect(new Set(v.options).size).toBe(5);
  });
  it("la clave apunta a la primera opción del banco tras barajar", () => {
    for (const v of VERBAL_BANK) {
      const item = presentVerbal(v, "s");
      if (item.view.kind !== "verbal") throw new Error();
      expect(item.view.options[item.key]).toBe(v.options[0]);
    }
  });
  it("hay ítems suficientes en cada nivel para un formulario", () => {
    for (let level = 1; level <= 5; level++) expect(VERBAL_BANK.filter((v) => v.level === level).length).toBeGreaterThanOrEqual(4);
  });
});
