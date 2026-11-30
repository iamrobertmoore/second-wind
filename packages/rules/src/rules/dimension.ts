import { normaliseKey } from "../normalise.js";
import type { Check, FitContext } from "../types.js";
import { requireEvidence } from "../evidence.js";

/** Each dimension the manual states must be met within its tolerance. Never invented. */
export function dimension(ctx: FitContext): Check {
  const wanted = ctx.part?.dimensions ?? [];
  if (ctx.part === undefined || wanted.length === 0) {
    return {
      rule: "dimension",
      result: "skipped",
      summary: "The manual gives no dimensions for this part.",
      citations: [],
    };
  }

  const offered = ctx.candidate.claims.dimensions ?? [];
  const lines: string[] = [];
  let failed = false;
  let missing = false;

  for (const d of wanted) {
    const claim = offered.find((o) => normaliseKey(o.name) === normaliseKey(d.name));
    const target = `${d.value} ${d.unit} (plus or minus ${d.tolerance})`;
    if (claim === undefined || !Number.isFinite(claim.value)) {
      missing = true;
      lines.push(`The manual gives ${d.name} as ${target}. The listing does not say.`);
    } else if (Math.abs(claim.value - d.value) <= d.tolerance) {
      lines.push(`${d.name}: ${claim.value} ${d.unit} is within ${target}.`);
    } else {
      failed = true;
      lines.push(`${d.name}: ${claim.value} ${d.unit} is outside ${target}.`);
    }
  }

  return requireEvidence({
    rule: "dimension",
    result: failed ? "does_not_fit" : missing ? "unknown" : "fits",
    summary: lines.join(" "),
    citations: [ctx.part.citation],
  });
}
