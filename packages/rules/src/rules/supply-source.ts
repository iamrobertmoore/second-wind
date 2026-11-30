import type { Check, FitContext } from "../types.js";
import { requireEvidence } from "../evidence.js";

/** A device the manual says is powered from another unit cannot be revived on its own. */
export function supplySource(ctx: FitContext): Check {
  const source = ctx.device.suppliedFrom;
  if (source === undefined) {
    return {
      rule: "supply_source",
      result: "skipped",
      summary: "The manual does not say the device is powered from another unit.",
      citations: [],
    };
  }
  return requireEvidence({
    rule: "supply_source",
    result: "does_not_fit",
    summary: `The manual says this device is supplied from ${source.units.join(" or ")}. On its own it cannot be revived.`,
    citations: [source.citation],
  });
}
