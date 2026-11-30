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
