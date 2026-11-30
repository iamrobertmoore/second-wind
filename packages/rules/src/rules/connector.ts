import { normaliseKey } from "../normalise.js";
import type { Check, FitContext } from "../types.js";
import { requireEvidence } from "../evidence.js";

/** Connector type and pin count must be equal, when the manual gives them. */
export function connector(ctx: FitContext): Check {
  const wanted = ctx.part?.connector;
  if (ctx.part === undefined || wanted === undefined) {
    return {
      rule: "connector",
      result: "skipped",
      summary: "The manual gives no connector for this part.",
      citations: [],
    };
  }

  const citations = [ctx.part.citation];
  const offered = ctx.candidate.claims.connector;
  const pins = wanted.pins === undefined ? "" : `, ${wanted.pins} pins`;
  const needs = `The manual gives a ${wanted.type} connector${pins}.`;

  if (offered === undefined || (wanted.pins !== undefined && offered.pins === undefined)) {
    return {
      rule: "connector",
      result: "unknown",
      summary: `${needs} The listing does not say. Ask the seller for the connector type and pin count.`,
      citations,
    };
  }

  const same =
    normaliseKey(offered.type) === normaliseKey(wanted.type) &&
    (wanted.pins === undefined || offered.pins === wanted.pins);
  return requireEvidence({
    rule: "connector",
    result: same ? "fits" : "does_not_fit",
    summary: same
      ? `${needs} The listing matches.`
      : `${needs} The listing says ${offered.type}${offered.pins === undefined ? "" : `, ${offered.pins} pins`}.`,
    citations,
  });
}
