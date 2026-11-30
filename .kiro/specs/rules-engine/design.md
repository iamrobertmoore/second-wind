# Design: rules-engine

Pure TypeScript functions in `packages/rules`. No I/O, no network, no dates, no randomness, no Node imports. The same code runs in Node and in the browser.

## Layout

```
packages/rules/src/
  types.ts          Device, Variant, Part, Candidate, Citation, Check, Verdict and helpers
  range.ts          isValidRange, contains
  normalise.ts      normaliseKey: lower case, no spaces, no hyphens
  variant.ts        resolveVariant(device, plate) -> VariantResolution
  evidence.ts       isCompleteCitation, requireEvidence (kept apart so rules do not import verdict.ts)
  verdict.ts        combine, decide
  rules/
    voltage.ts
    identity.ts
    connector.ts
    dimension.ts
    supply-source.ts
  index.ts          public exports
packages/rules/test/
  *.test.ts         examples, seeded from real data
  *.property.test.ts  the eight properties
  fixtures.ts       PL-225, PS-LX45P and the three belts
```

## Types

```ts
type Range = { min: number; max: number };
type Citation = { manual: string; page: string; url: string; quote?: string };
type Result = "fits" | "does_not_fit" | "unknown" | "skipped";
type Outcome = "fits" | "does_not_fit" | "unknown";

type Variant = {
  typeCode: string;
  supplyVolts: Range;
  supplyRanges?: Range[];
  frequencyHz?: Range;
  markets: string[];
  approvalMarks?: string[];
  citation: Citation;
};
type Part = {
  partNumber: string; description: string; citation: Citation;
  connector?: Connector; dimensions?: Dimension[]; safetyCritical?: boolean;
};
type Device = {
  make: string; model: string; variants: Variant[];
  sharedModels?: { model: string; citation: Citation }[];
  suppliedFrom?: { units: string[]; citation: Citation };
};
type Candidate = {
  claims: {
    models?: string[]; partNumbers?: string[]; ratedVolts?: Range;
    connector?: Connector; dimensions?: MeasuredDimension[];
  };
};
type PlateEvidence = {
  printedTypeCode?: string;
  printedSupplyVolts?: Range;
  approvalMarks?: { mark: string; market: string }[];
};
type Check = { rule: RuleName; result: Result; summary: string; citations: Citation[] };
type Verdict = {
  verdict: Outcome; checks: Check[]; variant: VariantResolution; requiresTechnician: boolean;
};
```

The plate evidence carries the market for each approval mark (BEAB: United Kingdom). The registry owns that mapping; the engine does not hard-code it.

## Variant resolution

`resolveVariant(device, plate)` returns `{ status, variant?, steps }`.

1. A printed type code found in the table (compared with `normaliseKey`): `confirmed`, no steps.
2. A printed type code not in the table: `unknown`.
3. No type code, and no printed range and no marks: `unknown`, no steps.
4. Otherwise start with all types. One step for the printed range removes types whose `supplyVolts` do not contain it, and types with more than one separate `supplyRanges` entry. One step per approval mark removes types whose `markets` do not include the mark's market.
5. Each step: `{ kind, evidence, removed, remaining, citation }`. The citation is the manual's variant table row for the first removed type, or for the first remaining type when nothing is removed.
6. One survivor: `inferred`. Zero or more than one: `unknown`.

Elimination only removes. A type is never added back, so the survivor cannot be a type the evidence rules out.

## Rules

Every rule has the signature `(ctx: FitContext) => Check`, where `FitContext = { device, variant: VariantResolution, part?: Part, candidate: Candidate }`. Each rule builds its check through `requireEvidence`.

- **voltage**: variant unknown gives unknown (text: photograph the rating plate). Part range missing or invalid gives unknown. Containment: `part.min <= device.min && part.max >= device.max`. Cites the variant row. The text says "inferred from the plate" when the status is `inferred`, otherwise "printed on the plate".
- **identity**: no part listed gives skipped. Match on part number, then device model, then manual-named shared models, all through `normaliseKey`. Match gives fits and names the claim. No match gives does_not_fit. Cites the parts list entry or the shared model citation. The text says the claim is the seller's statement.
- **connector**: manual connector absent gives skipped. Candidate connector absent gives unknown. Type compared with `normaliseKey`; pins compared only when the manual gives them, and a missing candidate pin count gives unknown.
- **dimension**: manual dimensions absent or empty gives skipped. Per dimension: candidate missing gives unknown, `abs(candidate - manual) <= tolerance` gives fits, otherwise does_not_fit. Any does_not_fit wins, then any unknown, else fits.
- **supply-source**: `device.suppliedFrom` present gives does_not_fit with the citation. Absent gives skipped.

## Combination and evidence

```ts
requireEvidence(check): Check   // fits or does_not_fit without a complete citation becomes unknown
combine(checks): Outcome        // does_not_fit > unknown > fits; skipped ignored; none applicable gives unknown
decide(ctx): Verdict            // runs the five rules, gates, combines
```

`combine` sees only the results, so shuffling cannot change it. `decide` runs the rules in a fixed order for display only.

Voltage is never `skipped` for an electrical part, so a verdict about an electrical part always contains a voltage check. (The `fit-gaps` spec makes it `skipped` for mechanical parts, with the reason "mechanical part: no electrical rating".) When the variant is unknown, that check is unknown, so the verdict cannot be fits. `decide` also forces the outcome to `unknown` if the combination says `fits` while the variant is unknown, as a second guard.

## Decisions

- **Empty or all-skipped is unknown.** The fixed combination reads "fits only if every applicable check fits". With nothing applicable that is vacuously true, which would let nothing pass as fits. The engine returns unknown instead. This is stricter and changes no case where a check exists.
- **A does_not_fit also needs a citation.** The owner is told the rule and the manual page that rejected the part. Without a page, the answer is unknown.
- **Invalid ranges** (min above max, NaN, infinite) count as missing.
- **Page is a string**, so a parts list reference such as "parts list, item 6" is allowed.
- **Safety-critical parts** are a flag on `Part`. The verdict carries `requiresTechnician`. The engine gives no repair guidance.
- **Test fixtures** are not registry data, but every value in them is copied from the registry files `pioneer-pl-225.json`, `sony-ps-lx45p.json` and `case-pioneer-pl-225-unit-1.json`, named in the comment at the top of `fixtures.ts`. They are copied, not imported, so `packages/rules` stays independent of `packages/registry`. Where the registry has no value (for example a page for the PL-223 shared model, or a frequency for a variant row), the fixture leaves the claim out and no test depends on it.
- **Several supply ranges.** A variant may list separate ranges in `supplyRanges` (PL-225 type RD: 110 to 127 V and 220 to 240 V). `supplyVolts` is then the overall span, so the voltage rule asks for a part that covers all of it. A single printed range rules such a variant out, because a plate for it would print both. `frequencyHz` and `approvalMarks` on a variant are optional, since the manual's variant table does not give them.
