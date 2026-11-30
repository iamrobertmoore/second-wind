import type { Range } from "./types.js";

/** A range is valid when both ends are finite and min is not above max. */
export function isValidRange(range: Range | undefined): range is Range {
  return (
    range !== undefined &&
    Number.isFinite(range.min) &&
    Number.isFinite(range.max) &&
    range.min <= range.max
  );
}

/** True when `outer` holds every value of `inner`. */
export function contains(outer: Range, inner: Range): boolean {
  return outer.min <= inner.min && outer.max >= inner.max;
}

export function formatRange(range: Range, unit: string): string {
  return `${range.min} to ${range.max} ${unit}`;
}
