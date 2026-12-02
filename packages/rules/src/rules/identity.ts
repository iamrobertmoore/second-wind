import { normaliseKey } from "../normalise.js";
import type { Check, FitContext } from "../types.js";
import { requireEvidence } from "../evidence.js";

const SELLER_NOTE = "A listing's claim is the seller's statement, not a measurement.";

/** The part claims the manual's part number, the exact model, or a model the manual names. */
export function identity(ctx: FitContext): Check {
  const { part, device, candidate } = ctx;
  if (part === undefined) {
    return {
      rule: "identity",
      result: "skipped",
      summary: "The manual lists no part to compare with.",
      citations: [],
    };
  }

  const partNumbers = candidate.claims.partNumbers ?? [];
  const models = candidate.claims.models ?? [];

  const numberClaim = partNumbers.find((n) => normaliseKey(n) === normaliseKey(part.partNumber));
  if (numberClaim !== undefined) {
    return requireEvidence({
      rule: "identity",
      result: "fits",
      summary: `The listing claims part number ${numberClaim}, which the manual lists as ${part.partNumber}. ${SELLER_NOTE}`,
      citations: [part.citation],
    });
  }

  const modelClaim = models.find((m) => normaliseKey(m) === normaliseKey(device.model));
  if (modelClaim !== undefined) {
    return requireEvidence({
      rule: "identity",
      result: "fits",
      summary: `The listing claims model ${modelClaim}, the exact model, but no part number. A part-number match would be stronger. ${SELLER_NOTE}`,
      citations: [part.citation],
    });
  }

  for (const shared of device.sharedModels ?? []) {
    const claim = models.find((m) => normaliseKey(m) === normaliseKey(shared.model));
    if (claim !== undefined) {
      return requireEvidence({
        rule: "identity",
        result: "fits",
        summary: `The listing claims model ${claim}, which the manual names as sharing the part. ${SELLER_NOTE}`,
        citations: [shared.citation],
      });
    }
  }

  return requireEvidence({
    rule: "identity",
    result: "does_not_fit",
    summary: `The listing claims neither part number ${part.partNumber} nor model ${device.model}. ${SELLER_NOTE}`,
    citations: [part.citation],
  });
}
