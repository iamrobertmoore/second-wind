import { describe, expect, it } from "vitest";
import { buildCaseView } from "../lib/case-view";
import { plateEvidence, toRulesDevice } from "../lib/adapter";
import { CASE_TARGETS, cases, findDevice } from "../lib/data";

const c = cases[0];
const registryDevice = c && findDevice(c.device.make, c.device.model);
if (!c || !registryDevice) throw new Error("the registry has no case to test");
const view = buildCaseView(c, registryDevice, CASE_TARGETS[c.case] ?? "");

describe("the PL-225 evidence card data", () => {
  it("reads the plate as a supply range and the BEAB mark, with no type code", () => {
    const plate = plateEvidence(c);
    expect(plate.printedTypeCode).toBeUndefined();
    expect(plate.printedSupplyVolts).toEqual({ min: 220, max: 240 });
    expect(plate.approvalMarks).toEqual([{ mark: "BEAB", market: "United Kingdom" }]);
  });

  it("infers type WB, not confirms it, with both elimination steps", () => {
    expect(view.variant.status).toBe("inferred");
    expect(view.variant.variant?.typeCode).toBe("WB");
    expect(view.variant.steps.map((s) => s.removed)).toEqual([["RD"], ["WEM"]]);
  });

  it("agrees with the type in the case file", () => {
    expect(view.variantAgreesWithCase).toBe(true);
  });

  it("rejects the generic belt by the identity rule", () => {
    const generic = view.candidates.find((x) => x.id === "belt-C");
    expect(generic?.verdict.verdict).toBe("does_not_fit");
    expect(generic?.verdict.checks.find((k) => k.rule === "identity")?.result).toBe("does_not_fit");
    expect(generic?.canOrder).toBe(false);
  });

  it("shows unknown, not fits, for listings that give no voltage", () => {
    for (const id of ["belt-A", "belt-B"]) {
      const candidate = view.candidates.find((x) => x.id === id);
      expect(candidate?.verdict.verdict, id).toBe("unknown");
      expect(candidate?.verdict.checks.find((k) => k.rule === "voltage")?.result).toBe("unknown");
      expect(candidate?.canOrder, id).toBe(false);
    }
  });

  it("has no outcome until the case file holds one", () => {
    expect(view.outcome).toBeUndefined();
  });

  it("gives every non-skipped check a citation", () => {
    for (const candidate of view.candidates) {
      for (const check of candidate.verdict.checks) {
        if (check.result !== "skipped" && check.rule !== "voltage") {
          expect(check.citations.length, `${candidate.id} ${check.rule}`).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("the adapter", () => {
  it("keeps both ranges of the dual-voltage type", () => {
    const { device } = toRulesDevice(registryDevice);
    const rd = device.variants.find((v) => v.typeCode === "RD");
    expect(rd?.supplyRanges).toEqual([
      { min: 110, max: 127 },
      { min: 220, max: 240 },
    ]);
    expect(rd?.supplyVolts).toEqual({ min: 110, max: 240 });
  });

  it("maps a device supplied from another unit", () => {
    const sony = findDevice("Sony", "PS-LX45P");
    if (!sony) throw new Error("missing PS-LX45P");
    expect(toRulesDevice(sony).device.suppliedFrom?.units).toEqual(["HST-D3", "HST-D4"]);
  });
});
