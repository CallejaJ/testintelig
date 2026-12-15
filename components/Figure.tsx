import type { Drawing } from "@/lib/items/types";

/** Draws a cube figure already projected by the server; colors come from theme tokens. */
export default function Figure({ drawing, label }: { drawing: Drawing; label: string }) {
  return (
    <svg viewBox={drawing.viewBox.join(" ")} role="img" aria-label={label} className="figure">
      {drawing.faces.map((f, i) => (
        <polygon key={i} points={f.points.map((p) => p.join(",")).join(" ")} className={`cube-${f.shade}`} />
      ))}
    </svg>
  );
}
