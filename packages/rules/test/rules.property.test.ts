import { describe, it } from "vitest";
import fc from "fast-check";
import { decide, identity, normaliseKey, resolveVariant, voltage } from "../src/index.js";
import type { Part, Range } from "../src/index.js";
import { pl225, peb1060, WB, beltCitation } from "./fixtures.js";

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
          part: peb1060,
          // Identity matches, so only the voltage rule can reject it.
          candidate: { claims: { partNumbers: ["PEB1060"], ratedVolts: rated } },
        });
        return result.verdict === "does_not_fit";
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
