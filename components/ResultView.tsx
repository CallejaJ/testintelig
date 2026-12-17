"use client";

import { t } from "@/lib/strings";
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
    <div className="narrow stack">
      <section className="panel score">
        <p className="eyebrow">CI estimado</p>
        <p className="score-value">{score.iq}</p>
        <p>
          Con un 90 % de confianza, tu CI está entre <strong>{score.ci90[0]}</strong> y <strong>{score.ci90[1]}</strong>.
        </p>
        <p className="muted small">
          Percentil {score.percentile.toLocaleString("es-ES")}: puntúas por encima de aproximadamente el{" "}
          {Math.round(score.percentile)} % de la muestra de referencia.
        </p>
        <div className="scale" aria-hidden>
          <div className="scale-track" />
          <div className="scale-ci" style={{ left: pos(score.ci90[0]), width: `calc(${pos(score.ci90[1])} - ${pos(score.ci90[0])})` }} />
          <div className="scale-mark" style={{ left: pos(score.iq) }} />
          {[70, 85, 100, 115, 130].map((tick) => (
            <span key={tick} className="scale-tick" style={{ left: pos(tick) }}>
              {tick}
            </span>
          ))}
        </div>
        {score.clamped ? (
          <p className="muted small">
            Tu puntuación está en un extremo de la escala ({IQ_MIN}–{IQ_MAX}); el test no tiene precisión suficiente más allá.
          </p>
        ) : null}
      </section>

      <section className="panel">
        <h2>Perfil orientativo por bloque</h2>
        <p className="panel-sub">Solo aciertos: con 7 a 15 preguntas por bloque no se puede dar un CI fiable de cada uno.</p>
        {result.blocks.map((b) => (
          <div key={b.id} className="profile-row">
            <div>
              <span>{b.title}</span>
              <span className="muted">
                {b.correct} / {b.total}
              </span>
            </div>
            <div className="bar">
              <span style={{ width: `${b.total ? (b.correct / b.total) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
        <p className="muted small">
          Las matrices se adaptan a tu nivel: si aciertas, las siguientes son más difíciles, así que un porcentaje parecido
          puede corresponder a niveles muy distintos.
        </p>
      </section>

      <section className="panel attest">
        <h2>Certificación on-chain</h2>
        <p className="panel-sub">
          Próximamente podrás registrar este resultado en una blockchain como prueba de que lo obtuviste en esta fecha. Solo
          se publicará este compromiso criptográfico, nunca tus datos:
        </p>
        <code className="hash">{certificate.commitment}</code>
        {result.certification.reasons.length ? (
          <ul className="check-list muted small">
            {result.certification.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        ) : null}
        <p>
          <button type="button" className="secondary cta" onClick={() => download(data)}>
            Descargar mi resultado (JSON)
          </button>
        </p>
        <p className="muted small">
          El archivo incluye la sal secreta que permite demostrar que el compromiso corresponde a tu resultado. Guárdalo.
        </p>
      </section>

      <div className="alert warn" role="note">
        <span>
          {t.disclaimer} Mientras no tengamos normas propias, la escala se ancla en la muestra de calibración de MaRs-IB
          (adultos de EE. UU.), y las preguntas de series, rotación y verbales usan dificultades provisionales.
        </span>
      </div>
    </div>
  );
}
