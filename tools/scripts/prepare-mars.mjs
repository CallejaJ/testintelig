// Prepara el banco MaRs-IB: copia las imágenes con nombres opacos a public/m
// y genera el manifiesto privado del servidor con los parámetros TRI.
// Uso: node tools/scripts/prepare-mars.mjs <stats.csv de ndawlab/mars-irt> <carpeta images de mars-ib-cat>
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";

const [statsCsv, imagesDir] = process.argv.slice(2);
if (!statsCsv || !imagesDir) throw new Error("uso: prepare-mars.mjs <stats.csv> <imagesDir>");
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
const outImg = path.join(root, "public", "m");
mkdirSync(outImg, { recursive: true });

const names = new Map(); // fichero origen -> nombre opaco
function opaque(src) {
  if (!names.has(src)) {
    const full = path.join(imagesDir, src);
    if (!existsSync(full)) throw new Error("falta " + full);
    const name = randomBytes(9).toString("base64url") + ".avif";
    copyFileSync(full, path.join(outImg, name));
    names.set(src, name);
  }
  return names.get(src);
}

const [header, ...rows] = readFileSync(statsCsv, "utf8").trim().split(/\r?\n/);
const cols = header.split(",");
const items = rows.map((line) => {
  const r = Object.fromEntries(line.split(",").map((v, i) => [cols[i], v]));
  const alpha = Number(r.alpha), beta = Number(r.beta);
  const base = `${r.item}_M_ss${r.shape_set}`;
  return {
    id: Number(r.item_id),
    template: Number(r.item),
    shapeSet: Number(r.shape_set),
    distractor: r.distractor,
    nRules: Number(r.n_rules),
    nElements: Number(r.n_elements),
    // Zorowitz et al. (2023): P = c + (1-c)·logit⁻¹(α·θ − β)  ⇒  b = β/α
    a: alpha,
    b: Math.round((beta / alpha) * 10000) / 10000,
    c: Number(r.gamma),
    matrix: opaque(`${base}.avif`),
    // options[0] es la respuesta correcta (T1 en el banco original)
    options: [1, 2, 3, 4].map((k) => opaque(`${r.item}_T${k}_ss${r.shape_set}_${r.distractor}.avif`)),
  };
});

const training = [1, 2, 3].map((t) => ({
  id: t,
  matrix: opaque(`training/${t}_M.avif`),
  options: [1, 2, 3, 4].map((k) => opaque(`training/${t}_T${k}.avif`)),
}));

writeFileSync(
  path.join(root, "lib", "server", "data", "mars-bank.json"),
  JSON.stringify({ source: "MaRs-IB (Chierchia et al. 2019), parámetros TRI de Zorowitz et al. 2023", items, training }, null, 0) + "\n",
);
console.log(`ítems: ${items.length}, imágenes: ${names.size}`);
