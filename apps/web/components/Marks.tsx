import type { ReactNode } from "react";
import type { Result } from "@second-wind/rules";

// Authored icons. One stroke weight (2.5 on a 24 grid), ink keylines, no glyphs.
const STROKE = 2.5;
const INK = "#111111";

type IconProps = { size?: number; className?: string };

const MARK_FILL: Record<Result, string> = {
  fits: "#147BD1",
  does_not_fit: "#E53935",
  unknown: "#FFCD00",
  skipped: "#D9D9D9",
};

/** The verdict mark. `Badge` draws it with its word; the empty result box draws the UNKNOWN mark alone. */
export function VerdictMark({ result, size = 22 }: { result: Result; size?: number }) {
  const symbol = {
    fits: <path d="M6.5 12.5l3.5 3.5 7.5-8.5" stroke="#FFFFFF" />,
    does_not_fit: <path d="M7.5 7.5l9 9M16.5 7.5l-9 9" stroke="#FFFFFF" />,
    unknown: (
      <>
        <path d="M9.2 9.4a2.9 2.9 0 1 1 4 2.7c-.8.4-1.2 1-1.2 1.9v.5" stroke={INK} />
        <circle cx="12" cy="17.6" r="1.5" fill={INK} stroke="none" />
      </>
    ),
    skipped: <path d="M7.5 12h9" stroke={INK} />,
  }[result];
  return (
    <svg
      className="mark"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="1.25" y="1.25" width="21.5" height="21.5" rx="4" fill={MARK_FILL[result]} stroke={INK} />
      {symbol}
    </svg>
  );
}

function Icon({ size = 22, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke={INK}
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export function ArrowRight(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 12h15M13.5 6.5L19 12l-5.5 5.5" stroke="currentColor" />
    </Icon>
  );
}

/** The belt, drawn as a keyed red band. It is the new part. */
export function BeltGlyph(props: IconProps) {
  return (
    <Icon {...props}>
      <ellipse cx="12" cy="12" rx="9" ry="5.5" strokeWidth="5" />
      <ellipse cx="12" cy="12" rx="9" ry="5.5" stroke="#E53935" />
    </Icon>
  );
}

/** A plain ink question mark for what is not there yet. It is not a verdict mark: no fill, no word. */
export function QuestionSign(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8.2 9a3.9 3.9 0 1 1 5.6 3.5c-1.2.6-1.8 1.4-1.8 2.5v.5" />
      <circle cx="12" cy="19.2" r="0.6" fill={INK} />
    </Icon>
  );
}

export function WarningSign(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3.5L21.5 20H2.5z" />
      <path d="M12 10v4.5" />
      <circle cx="12" cy="17.3" r="0.6" fill={INK} />
    </Icon>
  );
}

/** The "how to check this step" eye. */
export function LookSign(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
      <circle cx="12" cy="12" r="2.75" />
    </Icon>
  );
}

/** A plug pulled from its socket: the unplug reminder. */
export function UnplugSign(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 20l4.5-4.5" />
      <path d="M8 11l5 5-1.8 1.8a3.5 3.5 0 0 1-5-5z" />
      <path d="M14 10l2.5-2.5M11 7l2.5-2.5" />
      <path d="M16 13l4-4" />
    </Icon>
  );
}

/** The wordmark: a platter seen from above with a turning arrow. */
export function WordmarkSign(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="1.5" />
      <path d="M12 6.5a5.5 5.5 0 0 1 5.5 5.5" />
      <path d="M15.6 11.2l1.9 1.4 1.4-1.9" />
    </Icon>
  );
}
