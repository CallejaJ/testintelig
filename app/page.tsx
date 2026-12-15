import Link from "next/link";
import { DISCLAIMER } from "@/lib/copy";
import { PLAN, SCORED_ITEMS } from "@/lib/assessment/plan";

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-4xl font-semibold tracking-tight">Un test de razonamiento honesto</h1>
        <p className="max-w-2xl text-lg text-zinc-600">
          {SCORED_ITEMS} preguntas en unos 25 minutos. Te damos un CI estimado con su margen de error, calculado con
          Teoría de Respuesta al Ítem a partir de un banco de matrices calibrado en investigación. Gratis, sin registro y
          sin anuncios.
        </p>
        <Link
          href="/test"
          className="inline-block rounded-lg bg-accent px-6 py-3 font-medium text-white shadow-sm hover:opacity-90"
        >
          Empezar el test
        </Link>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {PLAN.map((b) => (
          <div key={b.id} className="rounded-xl border border-zinc-200 bg-white p-5">
            <h2 className="font-medium">{b.title}</h2>
            <p className="mt-1 text-sm text-zinc-600">{b.description}</p>
            <p className="mt-3 text-xs text-zinc-500">
              {b.levels.length} preguntas · {b.limitSec} s cada una{b.adaptive ? " · adaptativo" : ""}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <h2 className="mb-1 font-medium">Antes de empezar</h2>
        <p>{DISCLAIMER}</p>
      </section>
    </div>
  );
}
