import type { BlockId } from "@/lib/items/types";

/** Small looping illustration for each test block. Pure CSS animation, stopped by reduced motion. */
export default function BlockArt({ id }: { id: BlockId }) {
  if (id === "matrices")
    return (
      <div className="art art-matrix" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} style={{ animationDelay: `${(i % 3) * 0.18 + Math.floor(i / 3) * 0.32}s` }} />
        ))}
      </div>
    );
  if (id === "series")
    return (
      <div className="art art-series" aria-hidden="true">
        {["2", "4", "8", "16", "?"].map((n, i) => (
          <span key={n} style={{ animationDelay: `${i * 0.22}s` }}>
            {n}
          </span>
        ))}
      </div>
    );
  if (id === "rotation")
    return (
      <div className="art art-rotation" aria-hidden="true">
        <div className="cube3d">
          {["front", "back", "right", "left", "top", "bottom"].map((f) => (
            <span key={f} className={`face ${f}`} />
          ))}
        </div>
      </div>
    );
  return (
    <div className="art art-verbal" aria-hidden="true">
      {["A", ":", "B", "::", "C", ":", "?"].map((w, i) => (
        <span key={i} className={w === "?" ? "q" : undefined} style={{ animationDelay: `${i * 0.12}s` }}>
          {w}
        </span>
      ))}
    </div>
  );
}
