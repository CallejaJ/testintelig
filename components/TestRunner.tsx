"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { t } from "@/lib/strings";
import type { ServedItem } from "@/lib/assessment/engine";
import { PLAN, STEPS } from "@/lib/assessment/plan";
import type { AnswerResponse, FinishedTest } from "@/lib/server/test-service";
import ItemCard from "./ItemCard";
import { SoundOffIcon, SoundOnIcon } from "./icons";
import { countdownBeep, setSoundEnabled, soundEnabled, unlockAudio } from "@/lib/sound";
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

/** Waits for images so the timer does not run while they load. */
async function preload(item: ServedItem) {
  if (item.view.kind !== "matrix") return;
  await Promise.all(
    [item.view.matrix, ...item.view.options].map(
      (src) => new Promise<void>((resolve) => { const img = new Image(); img.onload = img.onerror = () => resolve(); img.src = src; }),
    ),
  );
}

/** Interstitial screens: block intros and the switch from practice to scored items. */
const needsInterstitial = (step: number) => {
  const s = STEPS[step];
  return s && s.index === 0;
};

export default function TestRunner() {
  const [phase, setPhase] = useState<Phase>({ kind: "consent" });
  const [consent, setConsent] = useState(false);
  const token = useRef<string>("");
  const busy = useRef(false);

  // Each new screen (block intro, item, feedback, result) starts at the top: on phones the
  // previous screen may have been scrolled, which left the new one hidden under the sticky header.
  const screen =
    phase.kind === "item" || phase.kind === "feedback"
      ? `${phase.kind}:${phase.item.step}`
      : phase.kind === "interstitial"
        ? `interstitial:${phase.step}`
        : phase.kind;
  useEffect(() => {
    if (screen !== "loading") window.scrollTo({ top: 0, behavior: "instant" });
  }, [screen]);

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
    unlockAudio();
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
      <div className="narrow stack">
        <section className="panel">
          <h2>Antes de empezar</h2>
          <ul className="check-list">
            <li>Son 40 preguntas puntuables en 4 bloques; cada bloque empieza con 2 de práctica que no cuentan.</li>
            <li>Cada pregunta tiene un tiempo límite. Si se acaba, cuenta como fallo.</li>
            <li>Busca un sitio tranquilo, sin ayuda ni calculadora. No recargues la página.</li>
            <li>Responder al azar muy deprisa invalida el resultado para certificarlo.</li>
          </ul>
        </section>
        <div className="alert warn" role="note">
          <span>{t.disclaimer}</span>
        </div>
        <label className="consent">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          He leído el aviso y entiendo que el resultado es una estimación informativa, no un diagnóstico.
        </label>
        <div>
          <button type="button" onClick={start} disabled={!consent} className="primary cta">
            <span className="btn-content">Empezar</span>
          </button>
        </div>
      </div>
    );

  if (phase.kind === "loading") return <p className="center muted">{t.loading}</p>;

  if (phase.kind === "error")
    return (
      <div className="narrow stack center">
        <div className="alert error" role="alert">
          <span>{t.error(phase.message)}</span>
        </div>
        <div>
          <button type="button" className="secondary cta" onClick={() => setPhase({ kind: "consent" })}>
            {t.restart}
          </button>
        </div>
      </div>
    );

  if (phase.kind === "interstitial") {
    const s = STEPS[phase.step];
    return (
      <div className="narrow stack center">
        <p className="eyebrow">
          Bloque {s.blockIndex + 1} de {PLAN.length}
        </p>
        <h1 className="section-title">{s.block.title}</h1>
        {s.practice ? (
          <>
            <p>{s.block.description}</p>
            <p className="muted small">
              Primero {s.block.practice} preguntas de práctica (no cuentan). Luego {s.block.levels.length} preguntas con{" "}
              {s.block.limitSec} s cada una{s.block.adaptive ? "; se adaptan a tu nivel" : ""}.
            </p>
          </>
        ) : (
          <p>Fin de la práctica. Ahora empiezan las {s.block.levels.length} preguntas que puntúan.</p>
        )}
        <div>
          <button type="button" onClick={() => void loadNext()} className="primary cta">
            <span className="btn-content">{s.practice ? t.startPractice : t.continue}</span>
          </button>
        </div>
      </div>
    );
  }

  if (phase.kind === "done") return <ResultView data={phase.data} />;

  const item = phase.item;
  return (
    <div className="narrow stack runner">
      <Progress
        item={item}
        timer={
          phase.kind === "item" ? (
            <Timer key={item.step} seconds={item.limitSec} onExpire={() => respond(item, phase.shownAt, null)} />
          ) : null
        }
      />
      {phase.kind === "item" ? (
        <>
          <ItemCard view={item.view} disabled={false} onChoose={(i) => respond(item, phase.shownAt, i)} />
          <Keyboard count={item.view.options.length} onChoose={(i) => respond(item, phase.shownAt, i)} />
        </>
      ) : (
        <>
          {/* Feedback and Continuar sit above the item, so the button is always in view. */}
          <div className="feedback-bar">
            <div className={`feedback ${phase.correct ? "ok" : "ko"}`}>
              {phase.correct ? "¡Correcto!" : phase.choice === null ? "Se acabó el tiempo." : "No es correcta."} La
              respuesta buena está marcada en verde.
            </div>
            <button type="button" autoFocus onClick={() => goTo(item.step + 1)} className="primary cta">
              <span className="btn-content">{t.continue}</span>
            </button>
          </div>
          <ItemCard view={item.view} disabled onChoose={() => {}} reveal={{ choice: phase.choice, key: phase.key }} />
        </>
      )}
    </div>
  );
}

/** Test header: the four blocks as steps, one segment per question in the block, and the countdown. */
function Progress({ item, timer }: { item: ServedItem; timer: React.ReactNode }) {
  return (
    <div className="hud">
      <ol className="hud-steps" aria-label={t.hud.blocks}>
        {PLAN.map((b, i) => {
          const state = i < item.blockIndex ? "done" : i === item.blockIndex ? "current" : "todo";
          return (
            <li key={b.id} className={`hud-step ${state}`} aria-current={state === "current" ? "step" : undefined}>
              <span className="hud-step-num">{state === "done" ? "✓" : i + 1}</span>
              <span className="hud-step-name">{t.hud.short[b.id]}</span>
            </li>
          );
        })}
      </ol>
      <div className="hud-main">
        <div className="hud-title">
          {item.practice ? (
            <span className="pill">{t.practice}</span>
          ) : (
            <span className="hud-label">{t.hud.questionLabel}</span>
          )}
        </div>
        <div className="hud-count" aria-label={t.hud.question(item.index + 1, item.count)}>
          <strong>{item.index + 1}</strong>
          <span>/ {item.count}</span>
        </div>
        <div className="hud-segments" aria-hidden="true">
          {Array.from({ length: item.count }, (_, i) => (
            <span key={i} className={i < item.index ? "done" : i === item.index ? "current" : undefined} />
          ))}
        </div>
      </div>
      <div className="hud-side">
        <SoundToggle />
        <div className="hud-timer">{timer}</div>
      </div>
    </div>
  );
}

const RING = 2 * Math.PI * 26;

function Timer({ seconds, onExpire }: { seconds: number; onExpire: () => void }) {
  const [ms, setMs] = useState(seconds * 1000);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  });
  useEffect(() => {
    const end = performance.now() + seconds * 1000;
    const id = setInterval(() => {
      const rest = end - performance.now();
      setMs(Math.max(0, rest));
      if (rest <= 0) {
        clearInterval(id);
        expire.current();
      }
    }, 100);
    return () => clearInterval(id);
  }, [seconds]);
  const left = Math.ceil(ms / 1000);
  const lastBeep = useRef(seconds);
  useEffect(() => {
    if (left <= 5 && left < lastBeep.current) {
      lastBeep.current = left;
      countdownBeep(left);
    }
  }, [left]);
  const fraction = ms / (seconds * 1000);
  const level = left <= 5 ? " low" : fraction <= 1 / 3 ? " mid" : "";
  return (
    <div className={`timer-ring${level}`} role="timer" aria-label={t.hud.secondsLeft(left)}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle className="track" cx="32" cy="32" r="26" />
        <circle
          className="arc"
          cx="32"
          cy="32"
          r="26"
          strokeDasharray={RING}
          strokeDashoffset={RING * (1 - fraction)}
        />
      </svg>
      <span className="timer-ring-value">{left}</span>
    </div>
  );
}

/** Mutes or unmutes the countdown beeps; the choice is remembered in this browser. */
function SoundToggle() {
  const [on, setOn] = useState(soundEnabled);
  const toggle = () => {
    const next = !on;
    setOn(next);
    setSoundEnabled(next);
    if (next) unlockAudio();
  };
  return (
    <button
      type="button"
      className="hud-sound"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? t.hud.soundOff : t.hud.soundOn}
      title={on ? t.hud.soundOff : t.hud.soundOn}
    >
      {on ? <SoundOnIcon /> : <SoundOffIcon />}
    </button>
  );
}

/** Keyboard shortcuts: A–F or 1–6. */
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
