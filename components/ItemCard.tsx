/* eslint-disable @next/next/no-img-element -- imágenes AVIF pequeñas servidas tal cual desde /public */
import type { ItemView } from "@/lib/items/types";
import Figure from "./Figure";

const LETTERS = "ABCDEF";

interface Props {
  view: ItemView;
  disabled: boolean;
  onChoose: (i: number) => void;
  /** En práctica, tras responder: qué eligió y cuál era la correcta. */
  reveal?: { choice: number | null; key: number };
}

function optionClass(i: number, reveal?: Props["reveal"]) {
  const base =
    "relative flex items-center justify-center rounded-xl border-2 bg-white transition focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200";
  if (!reveal) return `${base} border-zinc-200 hover:border-accent hover:shadow-sm`;
  if (i === reveal.key) return `${base} border-emerald-500 ring-4 ring-emerald-100`;
  if (i === reveal.choice) return `${base} border-rose-400 opacity-80`;
  return `${base} border-zinc-200 opacity-50`;
}

function Tag({ i }: { i: number }) {
  return <span className="absolute left-1.5 top-1 text-xs font-medium text-zinc-400">{LETTERS[i]}</span>;
}

export default function ItemCard({ view, disabled, onChoose, reveal }: Props) {
  const button = (i: number, child: React.ReactNode, extra = "") => (
    <button
      key={i}
      type="button"
      disabled={disabled}
      onClick={() => onChoose(i)}
      className={`${optionClass(i, reveal)} ${extra}`}
      aria-label={`Opción ${LETTERS[i]}`}
    >
      <Tag i={i} />
      {child}
    </button>
  );

  switch (view.kind) {
    case "matrix":
      return (
        <div className="space-y-6">
          <div className="mx-auto w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-2">
            <img src={view.matrix} alt="Matriz con una casilla vacía" className="w-full" />
          </div>
          <div className="grid grid-cols-4 gap-3">
            {view.options.map((src, i) =>
              button(i, <img src={src} alt={`Opción ${LETTERS[i]}`} className="w-full p-2" />, "aspect-square"),
            )}
          </div>
        </div>
      );
    case "series":
      return (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-2xl sm:text-3xl">
            {view.terms.map((t, i) => (
              <span key={i} className="rounded-lg bg-white px-3 py-2 shadow-sm ring-1 ring-zinc-200">
                {t}
              </span>
            ))}
            <span className="rounded-lg border-2 border-dashed border-accent px-4 py-2 text-accent">?</span>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {view.options.map((o, i) => button(i, <span className="py-4 font-mono text-2xl">{o}</span>))}
          </div>
        </div>
      );
    case "rotation":
      return (
        <div className="space-y-6">
          <div className="mx-auto aspect-square w-48 rounded-xl border-2 border-accent bg-accent-soft p-3">
            <Figure drawing={view.reference} label="Figura de referencia" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            {view.options.map((d, i) =>
              button(i, <div className="aspect-square w-full p-3"><Figure drawing={d} label={`Figura ${LETTERS[i]}`} /></div>),
            )}
          </div>
        </div>
      );
    case "verbal":
      return (
        <div className="space-y-6">
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <p className="text-sm text-zinc-500">{view.instruction}</p>
            <p className="mt-2 text-xl">{view.stem}</p>
          </div>
          <div className="grid gap-2">
            {view.options.map((o, i) =>
              button(i, <span className="w-full px-8 py-3 text-left text-lg">{o}</span>, "justify-start"),
            )}
          </div>
        </div>
      );
  }
}
