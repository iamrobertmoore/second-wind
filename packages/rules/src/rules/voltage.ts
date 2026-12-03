import { contains, formatRange, isValidRange } from "../range.js";
import type { Check, FitContext } from "../types.js";
import { requireEvidence } from "../evidence.js";

/**
 * The manual's part decides the kind. A listing's label counts only when there
 * is no manual part, so a seller cannot remove the voltage check from a mains part.
 */
function isMechanical(ctx: FitContext): boolean {
  const manualKind = ctx.part?.kind;
  return manualKind === "mechanical" || (manualKind === undefined && ctx.candidate.kind === "mechanical");
}

/**
 * For an electrical part, the rated range must contain the supply range of the exact variant.
 * For a part whose rating is a ceiling (a mains cord), the highest rated voltage must reach the highest supply voltage.
 */
export function voltage(ctx: FitContext): Check {
  const { variant, candidate } = ctx;

  if (isMechanical(ctx)) {
    return {
      rule: "voltage",
      result: "skipped",
      summary: "mechanical part: no electrical rating",
      citations: [],
    };
  }
  const known = variant.status === "confirmed" || variant.status === "inferred";

  if (!known || variant.variant === undefined) {
    return {
      rule: "voltage",
      result: "unknown",
      summary: "The variant is not known yet. Photograph the rating plate on the back of the device.",
      citations: [],
    };
  }

  const how = variant.status === "inferred" ? "inferred from the plate" : "printed on the plate";
  const supply = variant.variant.supplyVolts;
  const rated = candidate.claims.ratedVolts;
  const citations = [variant.variant.citation];
  const ranges = variant.variant.supplyRanges ?? [];
  const runsOn =
    ranges.length > 1
      ? `${ranges.map((r) => formatRange(r, "V")).join(" or ")}, so a part must cover ${formatRange(supply, "V")}`
      : formatRange(supply, "V");
  const type = `Type ${variant.variant.typeCode} (${how}) runs on ${runsOn}.`;

  if (!isValidRange(supply) || !isValidRange(rated)) {
    return {
      rule: "voltage",
      result: "unknown",
      summary: `${type} The listing gives no usable voltage rating. Ask the seller for it.`,
      citations,
    };
  }

  if (ctx.part?.ratingIsMaximum === true) {
    // A mains cord's rating is the most it can carry, so it fits any supply up to that.
    const fits = rated.max >= supply.max;
    return requireEvidence({
      rule: "voltage",
      result: fits ? "fits" : "does_not_fit",
      summary: fits
        ? `${type} A ${ctx.part.description.toLowerCase()} is rated for the most it can carry. The listing says up to ${rated.max} V, which is enough.`
        : `${type} A ${ctx.part.description.toLowerCase()} is rated for the most it can carry. The listing says up to ${rated.max} V, which is not enough.`,
      citations,
    });
  }

  const fits = contains(rated, supply);
  return requireEvidence({
    rule: "voltage",
    result: fits ? "fits" : "does_not_fit",
    summary: fits
      ? `${type} The listing says ${formatRange(rated, "V")}, which covers it.`
      : `${type} The listing says ${formatRange(rated, "V")}, which does not cover it.`,
    citations,
  });
}
