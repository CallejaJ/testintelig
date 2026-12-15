import type { Drawing } from "@/lib/items/types";

const FILL = ["#e0e7ff", "#a5b4fc", "#6366f1"] as const;

/** Dibuja una figura de cubos ya proyectada por el servidor. */
export default function Figure({ drawing, label }: { drawing: Drawing; label: string }) {
  return (
    <svg viewBox={drawing.viewBox.join(" ")} role="img" aria-label={label} className="h-full w-full">
      {drawing.faces.map((f, i) => (
        <polygon
          key={i}
          points={f.points.map((p) => p.join(",")).join(" ")}
          fill={FILL[f.shade]}
          stroke="#1e1b4b"
          strokeWidth={0.045}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
