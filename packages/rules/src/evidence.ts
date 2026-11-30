import type { Check, Citation } from "./types.js";

/** A citation is complete when its manual, page and URL are not blank. */
export function isCompleteCitation(citation: Citation): boolean {
  return (
    citation.manual.trim() !== "" &&
    citation.page.trim() !== "" &&
    citation.url.trim() !== ""
  );
}

/**
 * A check that says `fits` or `does_not_fit` must carry a complete citation.
 * Without one it becomes `unknown`. Other results pass through unchanged.
 */
export function requireEvidence(check: Check): Check {
  if (check.result !== "fits" && check.result !== "does_not_fit") return check;
  if (check.citations.some(isCompleteCitation)) return check;
  return {
    ...check,
    result: "unknown",
    summary: `No manual page backs this check, so it is unknown. ${check.summary}`,
  };
}
