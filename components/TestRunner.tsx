"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DISCLAIMER } from "@/lib/copy";
import type { ServedItem } from "@/lib/assessment/engine";
import { PLAN, STEPS } from "@/lib/assessment/plan";
import type { AnswerResponse, FinishedTest } from "@/lib/server/test-service";
import ItemCard from "./ItemCard";
import ResultView from "./ResultView";

type Phase =
  | { kind: "consent" }
  | { kind: "loading" }
  | { kind: "interstitial"; step: number }
  | { kind: "item"; item: ServedItem; shownAt: number }
  | { kind: "feedback"; item: ServedItem; choice: number | null; key: number; correct: boolean }
  | { kind: "done"; data: FinishedTest }
  | { kind: "error"; message: string };

export const LAST_RESULT_KEY = "testintelig:last-result";

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Error de conexión");
  return json as T;
}

/** Espera a que las imágenes estén listas para que el tiempo no corra mientras cargan. */
async function preload(item: ServedItem) {
  if (item.view.kind !== "matrix") return;
  await Promise.all(
    [item.view.matrix, ...item.view.options].map(
      (src) => new Promise<void>((resolve) => { const img = new Image(); img.onload = img.onerror = () => resolve(); img.src = src; }),
    ),
  );
}

/** Pantallas intermedias: presentación de cada bloque y paso de práctica a preguntas puntuables. */
const needsInterstitial = (step: number) => {
  const s = STEPS[step];
  return s && s.index === 0;
};

export default function TestRunner() {
  const [phase, setPhase] = useState<Phase>({ kind: "consent" });
  const [consent, setConsent] = useState(false);
  const token = useRef<string>("");
  const busy = useRef(false);

  const fail = (e: unknown) => setPhase({ kind: "error", message: e instanceof Error ? e.message : String(e) });

  const loadNext = useCallback(async () => {
    setPhase({ kind: "loading" });
    try {
      const r = await post<{ token: string; item: ServedItem }>("/api/test/next", { token: token.current });
      token.current = r.token;
      await preload(r.item);
      setPhase({ kind: "item", item: r.item, shownAt: performance.now() });
    } catch (e) {
      fail(e);
    }
  }, []);

  const goTo = useCallback((step: number) => {
    if (needsInterstitial(step)) setPhase({ kind: "interstitial", step });
    else void loadNext();
  }, [loadNext]);

  const start = async () => {
    setPhase({ kind: "loading" });
    try {
      token.current = (await post<{ token: string }>("/api/test/start", { consent: true })).token;
      goTo(0);
    } catch (e) {
      fail(e);
    }
  };

  const finish = useCallback((data: FinishedTest) => {
    try {
      localStorage.setItem(LAST_RESULT_KEY, JSON.stringify(data));
    } catch {}
    setPhase({ kind: "done", data });
  }, []);

  const respond = useCallback(
    async (item: ServedItem, shownAt: number, choice: number | null) => {
      if (busy.current) return;
      busy.current = true;
      try {
        const r = await post<AnswerResponse>("/api/test/answer", {
          token: token.current,
          step: item.step,
          choice,
          rtMs: Math.round(performance.now() - shownAt),
        });
        if (r.feedback) {
          if (!r.done) token.current = r.token;
          setPhase({ kind: "feedback", item, choice, ...r.feedback });
          if (r.done) finish(r);
          return;
        }
        if (r.done) return finish(r);
        token.current = r.token;
        goTo(item.step + 1);
      } catch (e) {
        fail(e);
      } finally {
        busy.current = false;
      }
    },
    [goTo, finish],
  );

  if (phase.kind === "consent")
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-3xl font-semibold tracking-tight">Antes de empezar</h1>
        <ul className="list-disc space-y-2 pl-5 text-zinc-700">
          <li>Son 40 preguntas puntuables en 4 bloques; cada bloque empieza con 2 de práctica que no cuentan.</li>
          <li>Cada pregunta tiene un tiempo límite. Si se acaba, cuenta como fallo.</li>
          <li>Busca un sitio tranquilo, sin ayuda ni calculadora. No recargues la página.</li>
          <li>Responder al azar muy deprisa invalida el resultado para certificarlo.</li>
        </ul>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{DISCLAIMER}</div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4" />
          He leído el aviso y entiendo que el resultado es una estimación informativa, no un diagnóstico.
        </label>
        <button
          type="button"
          onClick={start}
          disabled={!consent}
          className="rounded-lg bg-accent px-6 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Empezar
        </button>
      </div>
    );

  if (phase.kind === "loading") return <p className="py-20 text-center text-zinc-500">Cargando…</p>;

  if (phase.kind === "error")
    return (
      <div className="mx-auto max-w-xl space-y-4 py-10 text-center">
        <p className="text-lg">Algo ha fallado: {phase.message}</p>
        <button type="button" onClick={() => setPhase({ kind: "consent" })} className="rounded-lg border px-4 py-2">
          Volver a empezar
        </button>
      </div>
    );

  if (phase.kind === "interstitial") {
    const s = STEPS[phase.step];
    return (
      <div className="mx-auto max-w-xl space-y-5 py-10 text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-accent">
          Bloque {s.blockIndex + 1} de {PLAN.length}
        </p>
        <h1 className="text-3xl font-semibold">{s.block.title}</h1>
        {s.practice ? (
          <>
            <p className="text-zinc-700">{s.block.description}</p>
            <p className="text-sm text-zinc-500">
              Primero {s.block.practice} preguntas de práctica (no cuentan). Luego {s.block.levels.length} preguntas con{" "}
              {s.block.limitSec} s cada una{s.block.adaptive ? "; se adaptan a tu nivel" : ""}.
            </p>
          </>
        ) : (
          <p className="text-zinc-700">
            Fin de la práctica. Ahora empiezan las {s.block.levels.length} preguntas que puntúan.
          </p>
        )}
        <button type="button" onClick={() => void loadNext()} className="rounded-lg bg-accent px-6 py-3 font-medium text-white">
          {s.practice ? "Empezar la práctica" : "Continuar"}
        </button>
      </div>
    );
  }

  if (phase.kind === "done") return <ResultView data={phase.data} />;

  const item = phase.item;
  return (
    <div className="space-y-6">
      <Progress item={item} />
      {phase.kind === "item" ? (
        <>
          <Timer key={item.step} seconds={item.limitSec} onExpire={() => respond(item, phase.shownAt, null)} />
          <ItemCard view={item.view} disabled={false} onChoose={(i) => respond(item, phase.shownAt, i)} />
          <Keyboard count={item.view.options.length} onChoose={(i) => respond(item, phase.shownAt, i)} />
        </>
      ) : (
        <>
          <div
            className={`rounded-xl p-4 text-center font-medium ${phase.correct ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}
          >
            {phase.correct ? "¡Correcto!" : phase.choice === null ? "Se acabó el tiempo." : "No es correcta."} La respuesta
            buena está marcada en verde.
          </div>
          <ItemCard view={item.view} disabled onChoose={() => {}} reveal={{ choice: phase.choice, key: phase.key }} />
          <div className="text-center">
            <button type="button" onClick={() => goTo(item.step + 1)} className="rounded-lg bg-accent px-6 py-3 font-medium text-white">
              Continuar
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Progress({ item }: { item: ServedItem }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">
          {item.blockTitle}
          {item.practice ? <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Práctica</span> : null}
        </span>
        <span className="text-zinc-500">
          {item.index + 1} / {item.count}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200">
        <div className="h-full bg-accent transition-all" style={{ width: `${(item.step / item.total) * 100}%` }} />
      </div>
    </div>
  );
}

function Timer({ seconds, onExpire }: { seconds: number; onExpire: () => void }) {
  const [left, setLeft] = useState(seconds);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  });
  useEffect(() => {
    const end = performance.now() + seconds * 1000;
    const id = setInterval(() => {
      const ms = end - performance.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms <= 0) {
        clearInterval(id);
        expire.current();
      }
    }, 200);
    return () => clearInterval(id);
  }, [seconds]);
  const pct = (left / seconds) * 100;
  return (
    <div className="flex items-center gap-3" aria-live="off">
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-zinc-200">
        <div className={`h-full transition-all ${left <= 5 ? "bg-rose-500" : "bg-zinc-400"}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`w-10 text-right font-mono text-sm ${left <= 5 ? "text-rose-600" : "text-zinc-500"}`}>{left}s</span>
    </div>
  );
}

/** Atajos de teclado: A–F o 1–6. */
function Keyboard({ count, onChoose }: { count: number; onChoose: (i: number) => void }) {
  const choose = useRef(onChoose);
  useEffect(() => {
    choose.current = onChoose;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      const i = /^[1-6]$/.test(k) ? Number(k) - 1 : "ABCDEF".indexOf(k);
      if (i >= 0 && i < count) choose.current(i);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count]);
  return null;
}
