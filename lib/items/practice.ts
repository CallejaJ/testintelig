import type { VerbalSource } from "./verbal-bank";

/** Verbal practice items (not scored). */
export const VERBAL_PRACTICE: VerbalSource[] = [
  { id: "vp1", type: "analogia", level: 1, stem: "Perro es a ladrar como gato es a…", options: ["maullar", "rugir", "piar", "relinchar", "balar"] },
  { id: "vp2", type: "intruso", level: 1, stem: "rojo · azul · verde · mesa · amarillo", options: ["mesa", "rojo", "azul", "verde", "amarillo"] },
  { id: "vp3", type: "analogia", level: 1, stem: "Pie es a zapato como mano es a…", options: ["guante", "dedo", "brazo", "anillo", "uña"] },
  { id: "vp4", type: "intruso", level: 1, stem: "lunes · martes · enero · jueves · viernes", options: ["enero", "lunes", "martes", "jueves", "viernes"] },
  { id: "vp5", type: "relacion", level: 1, stem: "El panadero hace pan; el carpintero hace…", options: ["muebles", "casas", "clavos", "árboles", "herramientas"] },
  { id: "vp6", type: "intruso", level: 1, stem: "perro · caballo · vaca · sardina · oveja", options: ["sardina", "perro", "caballo", "vaca", "oveja"] },
];
