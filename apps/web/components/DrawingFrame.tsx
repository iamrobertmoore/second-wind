import type { CSSProperties, ReactNode } from "react";

export const VIEW_W = 720;
export const VIEW_H = 440;

/**
 * A label for a drawing, as HTML so it stays 14px or more however far the drawing shrinks.
 * Where the drawing is wide the label sits over it. Where it is narrow, a numbered pin sits at the
 * same anchor and the label moves to a numbered key under the drawing. The order of the labels is
 * the number of the pin.
 */
export type DrawingLabel = {
  /** Anchor in drawing units (0 to 720 across, 0 to the height down). Keep it 40 units from every edge. */
  x: number;
  y: number;
  /** Which side of the anchor the wide label grows from. */
  align?: "start" | "end" | "middle";
  /** The part the label points at. A leader runs from the anchor to here. */
  to?: [number, number];
  /** Short wording for over the drawing. The key under a narrow drawing uses `children`. */
  short?: ReactNode;
  children: ReactNode;
};

/** Text printed on a part of the drawing, such as the model on the rating plate. It has no box and no pin. */
export type DrawingPrint = {
  x: number;
  y: number;
  align?: "start" | "end" | "middle";
  children: ReactNode;
};

const SHIFT = { start: "0", end: "-100%", middle: "-50%" } as const;

/**
 * One keyline isometric drawing: the SVG, its labels, and the key that stands in for them when narrow.
 * The SVG has a title and a description. Labels are visible text, so they are not repeated in the description.
 */
export function DrawingFrame({
  id,
  title,
  desc,
  labels = [],
  prints = [],
  children,
  className,
  drawing,
  height = VIEW_H,
  callout,
}: {
  id: string;
  title: string;
  desc: string;
  labels?: DrawingLabel[];
  prints?: DrawingPrint[];
  children: ReactNode;
  className?: string;
  drawing?: string;
  /** Drawing units down. Most drawings use the default; the home drawing is taller. */
  height?: number;
  /**
   * Content that is itself the call-out, such as a verdict badge and its citation. It sits under the
   * drawing, has no number and is always shown. A numbered marker must point at something drawn, so a
   * thing that is not part of the drawing goes here instead.
   */
  callout?: ReactNode;
}) {
  const at = (l: { x: number; y: number }): CSSProperties => ({
    left: `${(l.x / VIEW_W) * 100}%`,
    top: `${(l.y / height) * 100}%`,
  });
  return (
    <div className="dfig" {...(drawing ? { "data-drawing": drawing } : {})}>
      <div className={className ? `dstage ${className}` : "dstage"}>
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
          {labels.map((l, i) =>
            l.to ? (
              <g key={`leader${i}`} data-leader={i + 1}>
                <path d={`M${l.x} ${l.y} L${l.to[0]} ${l.to[1]}`} />
                <circle cx={l.to[0]} cy={l.to[1]} r="3.5" fill="#111111" />
              </g>
            ) : null,
          )}
        </svg>
        {prints.map((p, i) => (
          <span
            key={`t${i}`}
            className="dprint"
            style={{ ...at(p), transform: `translate(${SHIFT[p.align ?? "start"]}, -50%)` }}
          >
            {p.children}
          </span>
        ))}
        {labels.map((l, i) => (
          <span
            key={`l${i}`}
            className="dlabel"
            style={{ ...at(l), transform: `translate(${SHIFT[l.align ?? "start"]}, -50%)` }}
          >
            {l.short ?? l.children}
          </span>
        ))}
        {labels.map((l, i) => (
          <span key={`p${i}`} className="dpin" data-pin={i + 1} aria-hidden="true" style={at(l)}>
            {i + 1}
          </span>
        ))}
      </div>
      {callout ? <div className="dcallout">{callout}</div> : null}
      {labels.length > 0 ? (
        <ol className="dkey">
          {labels.map((l, i) => (
            <li key={i}>
              <span className="dkey-n" aria-hidden="true">
                {i + 1}
              </span>
              <span>{l.children}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
