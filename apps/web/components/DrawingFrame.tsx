import type { CSSProperties, ReactNode } from "react";

export const VIEW_W = 720;
export const VIEW_H = 440;

/** A label set over a drawing as HTML, so it stays 14px or more however far the drawing shrinks. */
export type DrawingLabel = {
  /** Position in drawing units (0 to 720 across, 0 to 440 down). */
  x: number;
  y: number;
  /** Which side of the point the label grows from. */
  align?: "start" | "end" | "middle";
  children: ReactNode;
};

/**
 * One keyline isometric drawing: the SVG, with its labels as HTML over it.
 * The SVG has a title and a description. Labels are visible text, so they are not repeated in the description.
 */
export function DrawingFrame({
  id,
  title,
  desc,
  labels = [],
  children,
  className,
  drawing,
  height = VIEW_H,
}: {
  id: string;
  title: string;
  desc: string;
  labels?: DrawingLabel[];
  children: ReactNode;
  className?: string;
  drawing?: string;
  /** Drawing units down. Most drawings use the default; the home drawing is taller. */
  height?: number;
}) {
  return (
    <div className={className ? `dstage ${className}` : "dstage"} {...(drawing ? { "data-drawing": drawing } : {})}>
      <svg
        viewBox={`0 0 ${VIEW_W} ${height}`}
        role="img"
        aria-labelledby={`${id}-title ${id}-desc`}
        fill="none"
        stroke="#111111"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <title id={`${id}-title`}>{title}</title>
        <desc id={`${id}-desc`}>{desc}</desc>
        {children}
      </svg>
      {labels.map((l, i) => {
        const align = l.align ?? "start";
        const style: CSSProperties = {
          left: `${(l.x / VIEW_W) * 100}%`,
          top: `${(l.y / height) * 100}%`,
          transform: `translate(${align === "end" ? "-100%" : align === "middle" ? "-50%" : "0"}, -50%)`,
        };
        return (
          <span key={i} className="dlabel" style={style}>
            {l.children}
          </span>
        );
      })}
    </div>
  );
}
