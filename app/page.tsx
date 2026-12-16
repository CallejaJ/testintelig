import Link from "next/link";
import { t } from "@/lib/strings";
import { PLAN, SCORED_ITEMS } from "@/lib/assessment/plan";

export default function Home() {
  return (
    <div className="stack">
      <section className="hero">
        <h1>Un test de razonamiento honesto</h1>
        <p>
          {SCORED_ITEMS} preguntas en unos 25 minutos. Te damos un CI estimado con su margen de error, calculado con
          Teoría de Respuesta al Ítem a partir de un banco de matrices calibrado en investigación. Gratis, sin registro y
          sin anuncios.
        </p>
        <Link href="/test" className="primary-link">
          {t.start}
        </Link>
      </section>

      <section className="cards">
        {PLAN.map((b) => (
          <div key={b.id} className="panel">
            <h2>{b.title}</h2>
            <p className="panel-sub">{b.description}</p>
            <p className="card-meta">
              {b.levels.length} preguntas · {b.limitSec} s cada una{b.adaptive ? " · adaptativo" : ""}
            </p>
          </div>
        ))}
      </section>

      <div className="alert warn" role="note">
        <span>
          <strong>Antes de empezar.</strong> {t.disclaimer}
        </span>
      </div>
    </div>
  );
}
