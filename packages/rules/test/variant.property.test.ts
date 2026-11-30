import { describe, it } from "vitest";
import fc from "fast-check";
import { contains, resolveVariant } from "../src/index.js";
import type { Device, PlateEvidence, Variant } from "../src/index.js";
import { variantTableCitation } from "./fixtures.js";

const markets = ["United Kingdom", "Europe", "United States", "Australia"];

const rangeArb = fc
  .tuple(fc.integer({ min: 90, max: 260 }), fc.integer({ min: 90, max: 260 }))
  .map(([a, b]) => ({ min: Math.min(a, b), max: Math.max(a, b) }));

const variantsArb = fc
  .array(
    fc.record({
      supplyVolts: rangeArb,
      markets: fc.subarray(markets, { minLength: 1 }),
    }),
    { minLength: 1, maxLength: 6 },
  )
  .map((rows): Variant[] =>
    rows.map((row, i) => ({
      typeCode: `T${i}`,
      supplyVolts: row.supplyVolts,
      markets: row.markets,
      citation: variantTableCitation,
    })),
  );

const plateArb: fc.Arbitrary<PlateEvidence> = fc.record(
  {
    printedSupplyVolts: rangeArb,
    approvalMarks: fc.array(
      fc.record({ mark: fc.constant("MARK"), market: fc.constantFrom(...markets) }),
      { maxLength: 2 },
    ),
  },
  { requiredKeys: [] },
);

/** The independent oracle: which types survive this evidence. */
function survivors(variants: Variant[], plate: PlateEvidence): Variant[] {
  return variants.filter(
    (v) =>
      (plate.printedSupplyVolts === undefined || contains(v.supplyVolts, plate.printedSupplyVolts)) &&
      (plate.approvalMarks ?? []).every((m) => v.markets.includes(m.market)),
  );
}

describe("variant resolution, properties", () => {
  it("elimination never picks a type the evidence rules out, and two or more survivors give unknown", () => {
    fc.assert(
      fc.property(variantsArb, plateArb, (variants, plate) => {
        const device: Device = { make: "Test", model: "T-1", variants };
        const result = resolveVariant(device, plate);
        const alive = survivors(variants, plate);
        const hasEvidence =
          plate.printedSupplyVolts !== undefined || (plate.approvalMarks ?? []).length > 0;

        if (!hasEvidence) return result.status === "unknown";
        if (alive.length >= 2) return result.status === "unknown";
        if (alive.length === 0) return result.status === "unknown";
        return (
          result.status === "inferred" && result.variant?.typeCode === alive[0]?.typeCode
        );
      }),
    );
  });
});
