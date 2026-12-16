/* eslint-disable @next/next/no-img-element -- small AVIF files served as-is from /public */
import type { ItemView } from "@/lib/items/types";
import Figure from "./Figure";
import { t } from "@/lib/strings";

const LETTERS = "ABCDEF";

interface Props {
  view: ItemView;
  disabled: boolean;
  onChoose: (i: number) => void;
  /** Practice items only, after answering: what was chosen and which one was correct. */
  reveal?: { choice: number | null; key: number };
}

export default function ItemCard(props: Props) {
  const { view } = props;
  const ask = view.kind === "verbal" ? view.instruction : t.ask[view.kind];
  return (
    <section className="item-stage" aria-label={ask}>
      <p className="item-ask">{ask}</p>
      <ItemBody {...props} />
    </section>
  );
}

function ItemBody({ view, disabled, onChoose, reveal }: Props) {
  const option = (i: number, child: React.ReactNode, kind: "image" | "value" | "text" | "figure") => {
    const state = reveal ? ` revealed${i === reveal.key ? " is-key" : i === reveal.choice ? " is-wrong" : ""}` : "";
    return (
      <button
        key={i}
        type="button"
        disabled={disabled}
        onClick={() => onChoose(i)}
        className={`option ${kind}${state}`}
        aria-label={`Opción ${LETTERS[i]}`}
      >
        <span className="option-tag">{LETTERS[i]}</span>
        {child}
      </button>
    );
  };

  switch (view.kind) {
    case "matrix":
      return (
        <div className="item-layout">
          <div className="stimulus">
            <img src={view.matrix} alt="Matriz con una casilla vacía" />
          </div>
          <div className="options cols-4">
            {view.options.map((src, i) => option(i, <img src={src} alt={`Opción ${LETTERS[i]}`} />, "image"))}
          </div>
        </div>
      );
    case "series":
      return (
        <div className="item-layout series-layout">
          <div className="series">
            {view.terms.map((term, i) => (
              <span key={i} className="term">
                {term}
              </span>
            ))}
            <span className="term blank">?</span>
          </div>
          <div className="options cols-6">{view.options.map((o, i) => option(i, o, "value"))}</div>
        </div>
      );
    case "rotation":
      return (
        <div className="item-layout">
          <div className="figure-ref">
            <Figure drawing={view.reference} label="Figura de referencia" />
          </div>
          <div className="options cols-3">
            {view.options.map((d, i) => option(i, <Figure drawing={d} label={`Figura ${LETTERS[i]}`} />, "figure"))}
          </div>
        </div>
      );
    case "verbal":
      return (
        <div className="stack">
          <p className="stem">{view.stem}</p>
          <div className="options rows">{view.options.map((o, i) => option(i, o, "text"))}</div>
        </div>
      );
  }
}
