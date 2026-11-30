/** Keeps a value inside the range min to max. Pure: no I/O, no clock, no randomness. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
