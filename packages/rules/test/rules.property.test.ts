import { describe, it } from "vitest";
import fc from "fast-check";
import { combine, decide, identity, normaliseKey, resolveVariant, voltage } from "../src/index.js";
import type { Part, Range } from "../src/index.js";
import { pl225, pdg1012, peb1060, pyy1047, realPlate, WB, beltCitation } from "./fixtures.js";

const rangeArb = fc
  .tuple(fc.integer({ min: 0, max: 400 }), fc.integer({ min: 0, max: 400 }))
  .map(([a, b]): Range => ({ min: Math.min(a, b), max: Math.max(a, b) }));

describe("voltage rule, properties", () => {
  it("voltage containment: fits if and only if the part range contains the device range", () => {
    fc.assert(
      fc.property(rangeArb, rangeArb, (device, part) => {
        const unit = {
          ...pl225,
          variants: [{ ...WB, supplyVolts: device }],
        };
        const check = voltage({
          device: unit,
          variant: resolveVariant(unit, { printedTypeCode: "WB" }),
          candidate: { claims: { ratedVolts: part } },
        });
        const contained = part.min <= device.min && part.max >= device.max;
        return check.result === (contained ? "fits" : "does_not_fit");
      }),
    );
  });

  it("a part rated as a ceiling, such as a mains cord, fits if and only if its highest rating reaches the highest supply", () => {
    fc.assert(
      fc.property(rangeArb, rangeArb, (device, part) => {
        const unit = { ...pl225, variants: [{ ...WB, supplyVolts: device }] };
        const check = voltage({
          device: unit,
          variant: resolveVariant(unit, { printedTypeCode: "WB" }),
          part: pdg1012,
          candidate: { claims: { ratedVolts: part } },
        });
        return check.result === (part.max >= device.max ? "fits" : "does_not_fit");
      }),
    );
  });

  it("wrong voltage is always caught: a UK 220 to 240 V unit never accepts a part rated only within 100 to 130 V", () => {
    const within = fc
      .tuple(fc.integer({ min: 100, max: 130 }), fc.integer({ min: 100, max: 130 }))
      .map(([a, b]): Range => ({ min: Math.min(a, b), max: Math.max(a, b) }));
    fc.assert(
      fc.property(within, fc.boolean(), (rated, printed) => {
        const variant = printed
          ? resolveVariant(pl225, { printedTypeCode: "WB" })
          : resolveVariant(pl225, {
              printedSupplyVolts: { min: 220, max: 240 },
              approvalMarks: [{ mark: "BEAB", market: "United Kingdom" }],
            });
        const result = decide({
          device: pl225,
          variant,
          part: pyy1047,
          // Identity matches, so only the voltage rule can reject it.
          candidate: { claims: { partNumbers: ["PYY1047"], ratedVolts: rated } },
        });
        return result.verdict === "does_not_fit";
      }),
    );
  });
});

describe("voltage rule on mechanical parts, properties", () => {
  const text = fc.constantFrom("PL-225", "PEB1060", "belt", "PYY1047", "zz");
  const claimsArb = fc.record(
    {
      models: fc.array(text, { maxLength: 3 }),
      partNumbers: fc.array(text, { maxLength: 3 }),
      ratedVolts: rangeArb,
    },
    { requiredKeys: [] },
  );
  const variantArb = fc.constantFrom(
    resolveVariant(pl225, { printedTypeCode: "WB" }),
    resolveVariant(pl225, realPlate),
    resolveVariant(pl225, { printedTypeCode: "WEM" }),
    resolveVariant(pl225, { printedTypeCode: "ZZ" }),
    resolveVariant(pl225, {}),
  );
  // A mechanical candidate against the manual's mechanical belt, or against no listed part.
  const partArb = fc.constantFrom<Part | undefined>(peb1060, { ...peb1060 }, undefined);

  it("a mechanical candidate always skips the voltage check, whatever voltage it claims", () => {
    fc.assert(
      fc.property(claimsArb, variantArb, partArb, (claims, variant, part) => {
        const ctx = { device: pl225, variant, candidate: { kind: "mechanical" as const, claims } };
        const check = voltage(part === undefined ? ctx : { ...ctx, part });
        return check.result === "skipped" && check.summary === "mechanical part: no electrical rating";
      }),
    );
  });

  it("a skipped voltage check never changes the verdict: it equals the combination of the other checks", () => {
    fc.assert(
      fc.property(claimsArb, variantArb, partArb, (claims, variant, part) => {
        const ctx = { device: pl225, variant, candidate: { kind: "mechanical" as const, claims } };
        const full = decide(part === undefined ? ctx : { ...ctx, part });
        const others = full.checks.filter((c) => c.rule !== "voltage");
        const known = variant.status === "confirmed" || variant.status === "inferred";
        const expected = combine(others);
        return full.verdict === (!known && expected === "fits" ? "unknown" : expected);
      }),
    );
  });

  it("the voltage a mechanical candidate claims never changes its verdict", () => {
    fc.assert(
      fc.property(claimsArb, rangeArb, variantArb, (claims, other, variant) => {
        const run = (ratedVolts: Range) =>
          decide({
            device: pl225,
            variant,
            part: peb1060,
            candidate: { kind: "mechanical", claims: { ...claims, ratedVolts } },
          }).verdict;
        return run(other) === run({ min: 0, max: 1 });
      }),
    );
  });

  it("a listing's mechanical label never removes the voltage check from an electrical manual part", () => {
    fc.assert(
      fc.property(claimsArb, variantArb, fc.constantFrom(pyy1047, pdg1012), (claims, variant, part) => {
        const check = voltage({ device: pl225, variant, part, candidate: { kind: "mechanical", claims } });
        return check.result !== "skipped";
      }),
    );
  });

  it("an electrical part with a known variant always gets a fits or does_not_fit voltage answer when it states a rating", () => {
    fc.assert(
      fc.property(rangeArb, fc.constantFrom(pyy1047, pdg1012), (rated, part) => {
        const check = voltage({
          device: pl225,
          variant: resolveVariant(pl225, { printedTypeCode: "WB" }),
          part,
          candidate: { claims: { ratedVolts: rated } },
        });
        return check.result === "fits" || check.result === "does_not_fit";
      }),
    );
  });
});

const alphanumeric = fc.stringMatching(/^[A-Za-z0-9]{2,12}$/);

/** Re-writes a string with random case and random spaces or hyphens between characters. */
const respelt = (text: string) =>
  fc
    .tuple(
      fc.array(fc.boolean(), { minLength: text.length, maxLength: text.length }),
      fc.array(fc.constantFrom("", " ", "-", " - "), { minLength: text.length + 1, maxLength: text.length + 1 }),
    )
    .map(([upper, gaps]) =>
      [...text].map((ch, i) => (gaps[i] ?? "") + (upper[i] ? ch.toUpperCase() : ch.toLowerCase())).join("") +
      (gaps[text.length] ?? ""),
    );

describe("identity rule, properties", () => {
  const part = (partNumber: string): Part => ({ ...peb1060, partNumber, citation: beltCitation });
  const run = (listed: string, claimed: string) =>
    identity({
      device: { ...pl225, model: "ZZ-0", sharedModels: [] },
      variant: resolveVariant(pl225, {}),
      part: part(listed),
      candidate: { claims: { partNumbers: [claimed] } },
    }).result;

  it("normalisation: part numbers that differ only in case, spaces or hyphens match", () => {
    fc.assert(
      fc.property(
        alphanumeric.chain((n) => fc.tuple(fc.constant(n), respelt(n))),
        ([listed, claimed]) => run(listed, claimed) === "fits",
      ),
    );
  });

  it("normalisation: part numbers that differ in any other way do not match", () => {
    fc.assert(
      fc.property(alphanumeric, alphanumeric, (a, b) => {
        fc.pre(normaliseKey(a) !== normaliseKey(b));
        return run(a, b) === "does_not_fit";
      }),
    );
  });

  it("normalisation: changing one character of a part number breaks the match", () => {
    fc.assert(
      fc.property(alphanumeric, fc.nat(), (n, at) => {
        const i = at % n.length;
        const original = n[i] as string;
        const changed = /[a-z]/i.test(original) ? "7" : "k";
        const edited = n.slice(0, i) + (normaliseKey(original) === changed ? "q" : changed) + n.slice(i + 1);
        fc.pre(normaliseKey(edited) !== normaliseKey(n));
        return run(n, edited) === "does_not_fit";
      }),
    );
  });
});
