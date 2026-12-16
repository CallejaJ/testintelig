"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { t } from "@/lib/strings";

type Shape = "circle" | "square" | "triangle";
type Tone = "a" | "b" | "c";

// Rule of the demo matrix: each row keeps its shape, each column keeps its color.
const SHAPES: Shape[] = ["circle", "square", "triangle"];
const TONES: Tone[] = ["a", "b", "c"];
const MISSING = 8;
const OPTIONS: { shape: Shape; tone: Tone; correct: boolean }[] = [
  { shape: "triangle", tone: "a", correct: false },
  { shape: "triangle", tone: "c", correct: true },
  { shape: "square", tone: "c", correct: false },
];

// Phases of one loop: cells appear, options appear, a wrong guess, the right one flies in, celebration.
const TIMELINE = [1400, 1000, 1100, 900, 2600];
const DONE = TIMELINE.length - 1;

function Glyph({ shape, tone }: { shape: Shape; tone: Tone }) {
  const cls = `glyph tone-${tone}`;
  if (shape === "circle") return <circle className={cls} cx="20" cy="20" r="12" />;
  if (shape === "square") return <rect className={cls} x="9" y="9" width="22" height="22" rx="4" />;
  return <polygon className={cls} points="20,7 33,31 7,31" />;
}

function Cell({ shape, tone }: { shape: Shape; tone: Tone }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <Glyph shape={shape} tone={tone} />
    </svg>
  );
}

const SPARKS = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);

/** Self-solving 3×3 matrix shown on the landing page; static and solved when motion is reduced. */
export default function HeroPuzzle() {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(0);
  const [round, setRound] = useState(0);
  const current = reduce ? DONE : phase;

  useEffect(() => {
    if (reduce) return;
    const id = setTimeout(() => {
      if (phase === DONE) {
        setPhase(0);
        setRound((r) => r + 1);
      } else setPhase(phase + 1);
    }, TIMELINE[phase]);
    return () => clearTimeout(id);
  }, [phase, reduce]);

  const solved = current >= 3;

  return (
    <div className="puzzle" role="img" aria-label={t.home.puzzleLabel}>
      <div className="puzzle-board" key={round}>
        {Array.from({ length: 9 }, (_, i) => {
          const shape = SHAPES[Math.floor(i / 3)];
          const tone = TONES[i % 3];
          if (i === MISSING) {
            return (
              <div key={i} className={`puzzle-cell missing${solved ? " filled" : ""}`}>
                {solved ? (
                  <motion.div
                    layoutId={`answer-${round}`}
                    className="puzzle-piece"
                    transition={{ type: "spring", stiffness: 260, damping: 18 }}
                  >
                    <Cell shape={shape} tone={tone} />
                  </motion.div>
                ) : (
                  <motion.span
                    className="puzzle-question"
                    animate={{ scale: [1, 1.18, 1], rotate: [0, -6, 6, 0] }}
                    transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    ?
                  </motion.span>
                )}
                {current === DONE && !reduce && (
                  <span className="sparks" aria-hidden="true">
                    {SPARKS.map((a, k) => (
                      <motion.span
                        key={k}
                        className={`spark tone-${TONES[k % 3]}`}
                        initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                        animate={{ x: Math.cos(a) * 56, y: Math.sin(a) * 56, scale: 1, opacity: 0 }}
                        transition={{ duration: 0.9, ease: "easeOut", delay: 0.15 }}
                      />
                    ))}
                  </span>
                )}
              </div>
            );
          }
          return (
            <motion.div
              key={i}
              className="puzzle-cell"
              initial={{ scale: 0, rotate: -25, opacity: 0 }}
              animate={
                current === DONE && !reduce
                  ? { scale: [1, 1.12, 1], rotate: 0, opacity: 1 }
                  : { scale: 1, rotate: 0, opacity: 1 }
              }
              transition={
                current === DONE
                  ? { duration: 0.5, delay: 0.25 + i * 0.05 }
                  : { type: "spring", stiffness: 320, damping: 14, delay: i * 0.09 }
              }
            >
              <Cell shape={shape} tone={tone} />
            </motion.div>
          );
        })}
      </div>

      <div className="puzzle-options">
        <AnimatePresence>
          {current >= 1 &&
            OPTIONS.map((o, i) => {
              const flown = o.correct && solved;
              const wrongTry = !o.correct && o.tone === "a" && current === 2;
              return (
                <motion.div
                  key={`${round}-${i}`}
                  className={`puzzle-option${wrongTry ? " nope" : ""}${o.correct && current === 3 ? " pick" : ""}`}
                  initial={{ y: 30, opacity: 0 }}
                  animate={wrongTry ? { y: 0, opacity: 1, x: [0, -8, 8, -6, 6, 0] } : { y: 0, opacity: 1, x: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ type: "spring", stiffness: 300, damping: 16, delay: current === 1 ? i * 0.1 : 0 }}
                >
                  {!flown && (
                    <motion.div layoutId={o.correct ? `answer-${round}` : undefined} className="puzzle-piece">
                      <Cell shape={o.shape} tone={o.tone} />
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
        </AnimatePresence>
      </div>
    </div>
  );
}
