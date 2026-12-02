// Turns the repair spec's working words into words an owner would use. Display only:
// the generated spec files keep their own wording for Kiro.

export type OwnerContext = {
  /** The part, in lower case: "belt". */
  part: string;
  /** The device's model: "PL-225". */
  model: string;
  /** Candidate id to the name shown on the site: "belt-A" to "Belt A". */
  names: Record<string, string>;
};

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The step text as the website shows it. */
export function ownerText(text: string, ctx: OwnerContext): string {
  let out = text;
  out = out.replace(
    /the variant in [\w./-]+\.md: type (\w+), inferred from the plate/gi,
    "the variant worked out from your plate (type $1)",
  );
  out = out.replace(/the variant in [\w./-]+\.md: type (\w+)/gi, "the variant on your plate (type $1)");
  const claimsModel = /claims model/i.test(text);
  for (const id of Object.keys(ctx.names)) {
    const e = escape(id);
    out = out.replace(
      new RegExp(`the listing you order is ${e} and it names model ([\\w-]+)`, "gi"),
      `the ${ctx.part} you order is listed as fitting the $1`,
    );
    out = out.replace(
      new RegExp(`the accepted listing ${e}`, "gi"),
      claimsModel
        ? `the ${ctx.part} you ordered (listed as fitting the ${ctx.model})`
        : `the ${ctx.part} you ordered`,
    );
    out = out.replace(new RegExp(`\\b${e}\\b`, "g"), ctx.names[id] ?? id);
  }
  out = out.replace(/\b(?:requirements|design|tasks)\.md\b/gi, "the repair spec");
  return out;
}

const SELLER_NOTE = "A listing's claim is the seller's statement, not a measurement.";

/** A check's summary without the seller sentence, for a page that says it once in its intro. */
export function withoutSellerNote(summary: string): string {
  return summary.replace(SELLER_NOTE, "").replace(/\s+/g, " ").trim();
}

const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

const OBSERVATION_LABELS: Record<string, string> = {
  symptom: "Symptom",
  belt: "Belt",
  manual_troubleshooting: "Manual troubleshooting",
  start_procedure: "How to start it",
  motor: "Motor",
  cartridge: "Cartridge",
};

/** A case-file key as a label in sentence case: "approval_mark" to "Approval mark". */
export function observationLabel(key: string): string {
  return OBSERVATION_LABELS[key] ?? capital(key.replace(/_/g, " "));
}

/** An observation from the case file as a plain sentence. Display only. */
export function observationText(text: string): string {
  let out = text.trim();
  out = out.replace(/\s*\((?:photo|video|frame)s? [\w.-]+: ([^)]*)\)/gi, " ($1)");
  out = out.replace(/^(\w+) \(([^)]*)\)$/, (_m, head: string, inner: string) => `${head}. ${capital(inner)}.`);
  out = out.replace(/^runs:\s*(\w)/i, (_m, first: string) => first.toUpperCase());
  out = out.replace(/^unknown;\s*video frames suggest\s+/i, "Not known. The video suggests ");
  out = out.replace(/^unknown;\s*(\w)/i, (_m, first: string) => `Not known. ${first.toUpperCase()}`);
  out = out.replace(/\s*Irrelevant to the strobe-disc payoff\.?/i, " It does not matter for the speed check.");
  out = out.replace(/\b(\d{1,2}) Nov (\d{4})/g, "$1 November $2");
  out = capital(out);
  if (!/[.!?]$/.test(out)) out = `${out}.`;
  return out;
}

const SKIPPED_WORD: Record<string, string> = {
  voltage: "rating",
  connector: "connector",
  dimension: "size",
  supply_source: "power source",
};

/** "4 checks skipped: the manual gives no rating, connector, size or power source". Empty when none were skipped. */
export function skippedLine(checks: { rule: string; result: string }[]): string {
  const skipped = checks.filter((c) => c.rule !== "identity" && c.result === "skipped");
  if (skipped.length === 0) return "";
  const words = skipped.map((c) => SKIPPED_WORD[c.rule] ?? c.rule.replace(/_/g, " "));
  const list = words.length > 1 ? `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}` : (words[0] ?? "");
  return `${skipped.length} ${skipped.length === 1 ? "check" : "checks"} skipped: the manual gives no ${list}`;
}

/** The step count, as the cards on screen. */
export function stepCountLine(cards: number): string {
  return `There ${cards === 1 ? "is 1 step card" : `are ${cards} step cards`}, one drawing each. Together they cover the whole repair, from unplugging to the speed check.`;
}
