import { contains, formatRange, isValidRange } from "../range.js";
import type { Check, FitContext } from "../types.js";
import { requireEvidence } from "../evidence.js";

/** The part's rated range must contain the supply range of the exact variant. */
export function voltage(ctx: FitContext): Check {
  const { variant, candidate } = ctx;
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
  const type = `Type ${variant.variant.typeCode} (${how}) runs on ${formatRange(supply, "V")}.`;

  if (!isValidRange(supply) || !isValidRange(rated)) {
    return {
      rule: "voltage",
      result: "unknown",
      summary: `${type} The listing gives no usable voltage rating. Ask the seller for it.`,
      citations,
    };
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
