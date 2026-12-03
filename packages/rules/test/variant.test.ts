import { describe, expect, it } from "vitest";
import { resolveVariant } from "../src/index.js";
import { pl225, realPlate } from "./fixtures.js";

describe("variant resolution", () => {
  it("confirms the variant when the plate prints the type code", () => {
    const result = resolveVariant(pl225, { printedTypeCode: "wb" });
    expect(result.status).toBe("confirmed");
    expect(result.variant?.typeCode).toBe("WB");
    expect(result.steps).toEqual([]);
  });

  it("infers type WB from the real plate in two steps", () => {
    const result = resolveVariant(pl225, realPlate);
    expect(result.status).toBe("inferred");
    expect(result.variant?.typeCode).toBe("WB");
    expect(result.steps).toHaveLength(2);
    expect(result.steps[0]).toMatchObject({ kind: "supply_range", removed: ["RD"], remaining: ["WEM", "WB"] });
    expect(result.steps[1]).toMatchObject({ kind: "approval_mark", removed: ["WEM"], remaining: ["WB"] });
    expect(result.steps[0]?.evidence).toContain("220 to 240 V");
    expect(result.steps[1]?.evidence).toContain("BEAB");
    expect(result.steps[0]?.citation.page).toBe("2");
  });

  it("does not let a single printed range keep the dual-range export type", () => {
    const result = resolveVariant(pl225, { printedSupplyVolts: { min: 110, max: 127 } });
    expect(result.status).toBe("unknown");
    expect(result.steps[0]?.remaining).toEqual([]);
  });

  it("infers the export type RD from a plate that prints both of its ranges", () => {
    const result = resolveVariant(pl225, {
      printedSupplyRanges: [
        { min: 110, max: 127 },
        { min: 220, max: 240 },
      ],
    });
    expect(result.status).toBe("inferred");
    expect(result.variant?.typeCode).toBe("RD");
    expect(result.steps[0]?.removed).toEqual(["WEM", "WB"]);
    expect(result.steps[0]?.evidence).toContain("2 separate ranges");
  });

  it("treats a single entry in the list of printed ranges like one printed range", () => {
    const result = resolveVariant(pl225, {
      printedSupplyRanges: [{ min: 220, max: 240 }],
      approvalMarks: [{ mark: "BEAB", market: "United Kingdom" }],
    });
    expect(result.status).toBe("inferred");
    expect(result.variant?.typeCode).toBe("WB");
  });

  it("stays unknown when two printed ranges match no type in the table", () => {
    const result = resolveVariant(pl225, {
      printedSupplyRanges: [
        { min: 100, max: 100 },
        { min: 220, max: 240 },
      ],
    });
    expect(result.status).toBe("unknown");
  });

  it("stays unknown when the supply range alone leaves two types", () => {
    const result = resolveVariant(pl225, { printedSupplyVolts: { min: 220, max: 240 } });
    expect(result.status).toBe("unknown");
    expect(result.steps[0]?.remaining).toEqual(["WEM", "WB"]);
  });

  it("stays unknown when the plate gives nothing", () => {
    expect(resolveVariant(pl225, {}).status).toBe("unknown");
  });

  it("does not infer from an empty plate even when the table has one row", () => {
    const single = { ...pl225, variants: pl225.variants.slice(1, 2) };
    expect(resolveVariant(single, {}).status).toBe("unknown");
  });

  it("stays unknown when the printed type code is not in the table", () => {
    expect(resolveVariant(pl225, { printedTypeCode: "ZZ" }).status).toBe("unknown");
  });

  it("stays unknown when the evidence rules out every type", () => {
    expect(resolveVariant(pl225, { printedSupplyVolts: { min: 100, max: 110 } }).status).toBe("unknown");
  });
});
