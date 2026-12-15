"use client";

import { DISCLAIMER } from "@/lib/copy";
import { IQ_MAX, IQ_MIN } from "@/lib/irt/score";
import type { FinishedTest } from "@/lib/server/test-service";

const pos = (x: number) => `${((x - IQ_MIN) / (IQ_MAX - IQ_MIN)) * 100}%`;

function download(data: FinishedTest) {
  const blob = new Blob([JSON.stringify({ ...data.certificate, resultToken: undefined }, null, 2)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `testintelig-resultado-${data.certificate.claim.completedAt.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function ResultView({ data }: { data: FinishedTest }) {
  const { result, certificate } = data;
  const { score } = result;
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm">
        <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">CI estimado</p>
        <p className="mt-1 text-7xl font-semibold tracking-tight text-accent">{score.iq}</p>
        <p className="mt-2 text-zinc-700">
          Con un 90 % de confianza, tu CI está entre <strong>{score.ci90[0]}</strong> y <strong>{score.ci90[1]}</strong>.
        </p>
        <p className="text-sm text-zinc-500">
          Percentil {score.percentile.toLocaleString("es-ES")}: puntúas por encima de aproximadamente el{" "}
          {Math.round(score.percentile)} % de la muestra de referencia.
        </p>

        <div className="relative mx-auto mt-6 h-10 max-w-md" aria-hidden>
          <div className="absolute top-4 h-2 w-full rounded-full bg-zinc-100" />
          <div
            className="absolute top-4 h-2 rounded-full bg-indigo-200"
            style={{ left: pos(score.ci90[0]), width: `calc(${pos(score.ci90[1])} - ${pos(score.ci90[0])})` }}
          />
          <div className="absolute top-2.5 h-5 w-1 -translate-x-1/2 rounded bg-accent" style={{ left: pos(score.iq) }} />
          {[70, 85, 100, 115, 130].map((t) => (
            <span key={t} className="absolute top-7 -translate-x-1/2 text-[10px] text-zinc-400" style={{ left: pos(t) }}>
              {t}
            </span>
          ))}
        </div>
        {score.clamped ? (
          <p className="mt-4 text-xs text-zinc-500">
            Tu puntuación está en un extremo de la escala ({IQ_MIN}–{IQ_MAX}); el test no tiene precisión suficiente más allá.
          </p>
        ) : null}
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Perfil orientativo por bloque</h2>
        <p className="text-sm text-zinc-500">
          Solo aciertos: con 7 a 15 preguntas por bloque no se puede dar un CI fiable de cada uno.
        </p>
        {result.blocks.map((b) => (
          <div key={b.id} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>{b.title}</span>
              <span className="text-zinc-500">
                {b.correct} / {b.total}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-zinc-200">
              <div className="h-full bg-accent" style={{ width: `${b.total ? (b.correct / b.total) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
        {result.blocks.find((b) => b.id === "matrices") ? (
          <p className="text-xs text-zinc-500">
            Las matrices se adaptan a tu nivel: si aciertas, las siguientes son más difíciles, así que un porcentaje
            parecido puede corresponder a niveles muy distintos.
          </p>
        ) : null}
      </section>

      <section className="space-y-2 rounded-xl border border-zinc-200 bg-white p-5 text-sm">
        <h2 className="font-medium">Certificación on-chain</h2>
        <p className="text-zinc-600">
          Próximamente podrás registrar este resultado en una blockchain como prueba de que lo obtuviste en esta fecha.
          Solo se publicará este compromiso criptográfico, nunca tus datos:
        </p>
        <code className="block break-all rounded bg-zinc-100 p-2 font-mono text-xs">{certificate.commitment}</code>
        {result.certification.reasons.length ? (
          <ul className="list-disc space-y-1 pl-5 text-zinc-500">
            {result.certification.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        ) : null}
        <button type="button" onClick={() => download(data)} className="mt-2 rounded-lg border border-zinc-300 px-4 py-2 hover:bg-zinc-50">
          Descargar mi resultado (JSON)
        </button>
        <p className="text-xs text-zinc-500">
          El archivo incluye la sal secreta que permite demostrar que el compromiso corresponde a tu resultado. Guárdalo.
        </p>
      </section>

      <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p>{DISCLAIMER}</p>
        <p className="mt-2">
          Mientras no tengamos normas propias, la escala se ancla en la muestra de calibración de MaRs-IB (adultos de
          EE. UU.), y las preguntas de series, rotación y verbales usan dificultades provisionales. Tómalo como una
          estimación aproximada.
        </p>
      </section>
    </div>
  );
}
