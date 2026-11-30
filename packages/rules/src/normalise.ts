/** Compares names and part numbers by ignoring case, spaces and hyphens, and nothing else. */
export function normaliseKey(value: string): string {
  return value.toLowerCase().replace(/[\s-]/g, "");
}
