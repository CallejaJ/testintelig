import type { Metadata } from "next";
import { DISCLAIMER, MARS_ATTRIBUTION } from "@/lib/copy";
import { CALIBRATION_PHASE, PLAN, TEST_VERSION } from "@/lib/assessment/plan";

export const metadata: Metadata = { title: "Método y licencias · Testintelig" };

export default function Metodo() {
  return (
    <article className="prose-zinc mx-auto max-w-2xl space-y-6 text-zinc-700 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-zinc-900">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">Método y licencias</h1>
      <p>
        Versión del test {TEST_VERSION} · fase de calibración {CALIBRATION_PHASE}.
      </p>

      <h2>Qué mide</h2>
      <p>
        Capacidad cognitiva general (g) a través de cuatro bloques:{" "}
        {PLAN.map((b) => `${b.title.toLowerCase()} (${b.levels.length})`).join(", ")}. Cada bloque empieza con 2
        preguntas de práctica que no puntúan.
      </p>

      <h2>Cómo se puntúa</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          Teoría de Respuesta al Ítem: modelo logístico de 3 parámetros. Las matrices usan los parámetros publicados de
          MaRs-IB (azar c = 0,25); las demás preguntas usan c = 1/nº de opciones y una dificultad provisional calculada
          a partir de sus rasgos (número de reglas, ángulo de giro, etc.) hasta que se calibren con datos.
        </li>
        <li>
          Tu nivel θ se estima con EAP (media a posteriori) con un prior normal N(0, 1) usando todas tus respuestas.
        </li>
        <li>
          CI = 100 + 15·θ, con intervalo de confianza al 90 % = CI ± 1,645 · 15 · SE(θ), recortado entre 55 y 145.
        </li>
        <li>
          El bloque de matrices es adaptativo: cada matriz se elige entre las 5 más informativas para tu nivel actual,
          sin repetir plantilla.
        </li>
      </ul>

      <h2>Limitaciones</h2>
      <p>{DISCLAIMER}</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Hasta tener normas propias, la escala se ancla en adultos de EE. UU. (muestra de calibración de MaRs-IB).</li>
        <li>Sin supervisión no se puede descartar ayuda externa; el tiempo límite lo reduce pero no lo elimina.</li>
        <li>La precisión cae en los extremos: por debajo de 70 o por encima de 130 el margen de error crece.</li>
        <li>El bloque verbal depende del idioma y la cultura; por eso pesa menos (7 de 40 preguntas).</li>
      </ul>

      <h2 id="licencias">Licencias y atribución</h2>
      <p>{MARS_ATTRIBUTION}</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          Chierchia, G., Fuhrmann, D., Knoll, L. J., Pi-Sunyer, B. P., Sakhardande, A. L. y Blakemore, S.-J. (2019).{" "}
          <a className="underline" href="https://doi.org/10.1098/rsos.190232">
            The matrix reasoning item bank (MaRs-IB)
          </a>
          . Royal Society Open Science, 6(10), 190232. Materiales originales en{" "}
          <a className="underline" href="https://osf.io/g96f4/">
            OSF
          </a>
          .
        </li>
        <li>
          Zorowitz, S., Chierchia, G., Blakemore, S.-J. y Daw, N. D. (2023).{" "}
          <a className="underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10551052">
            An item response theory analysis of the Matrix Reasoning Item Bank (MaRs-IB)
          </a>
          . Parámetros en{" "}
          <a className="underline" href="https://github.com/ndawlab/mars-irt">
            ndawlab/mars-irt
          </a>{" "}
          (MIT).
        </li>
        <li>
          Imágenes en formato AVIF tomadas de{" "}
          <a className="underline" href="https://github.com/jakub-jedrusiak/mars-ib-cat">
            jakub-jedrusiak/mars-ib-cat
          </a>
          .
        </li>
        <li>Las series, figuras 3D y preguntas verbales son propias del proyecto.</li>
      </ul>
      <p>
        Los autores de MaRs-IB advierten de que su banco no es un test de CI y no tiene normas poblacionales. Por eso aquí
        el resultado se presenta como CI <em>estimado</em>, con su margen de error, y este proyecto es gratuito y sin
        ánimo de lucro, como exige la licencia.
      </p>
    </article>
  );
}
