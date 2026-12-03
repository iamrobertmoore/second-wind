import { requireEvidence } from "./evidence.js";
import { connector } from "./rules/connector.js";
import { dimension } from "./rules/dimension.js";
import { identity } from "./rules/identity.js";
import { supplySource } from "./rules/supply-source.js";
import { voltage } from "./rules/voltage.js";
import type { Check, FitContext, Outcome, Result, Verdict } from "./types.js";

export { isCompleteCitation, requireEvidence } from "./evidence.js";

/**
 * The fixed combination: any does_not_fit gives does_not_fit, else any unknown
 * gives unknown, else fits. Skipped is ignored. With nothing applicable the
 * answer is unknown, because nothing was checked.
 */
export function combineResults(results: readonly Result[]): Outcome {
  const applicable = results.filter((result) => result !== "skipped");
  if (applicable.includes("does_not_fit")) return "does_not_fit";
  if (applicable.length === 0 || applicable.includes("unknown")) return "unknown";
  return "fits";
}

export function combine(checks: readonly Check[]): Outcome {
  return combineResults(checks.map((check) => check.result));
}

/** Runs the five rules, gates each on evidence, and combines them. */
export function decide(ctx: FitContext): Verdict {
  const checks = [voltage, identity, connector, dimension, supplySource].map((rule) =>
    requireEvidence(rule(ctx)),
  );
  const variantKnown = ctx.variant.status === "confirmed" || ctx.variant.status === "inferred";
  const combined = combine(checks);
  return {
    verdict: !variantKnown && combined === "fits" ? "unknown" : combined,
    checks,
    variant: ctx.variant,
    requiresTechnician: ctx.part?.safetyCritical === true,
  };
}
