import { describe, expect, it } from "vitest";
import { buildCaseView, longDate } from "../lib/case-view";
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

  it("fits belts A and B with the voltage check skipped and its reason, so both can be ordered", () => {
    for (const id of ["belt-A", "belt-B"]) {
      const candidate = view.candidates.find((x) => x.id === id);
      expect(candidate?.verdict.verdict, id).toBe("fits");
      const voltage = candidate?.verdict.checks.find((k) => k.rule === "voltage");
      expect(voltage?.result, id).toBe("skipped");
      expect(voltage?.summary, id).toBe("mechanical part: no electrical rating");
      expect(candidate?.canOrder, id).toBe(true);
    }
  });

  it("shows the motor as running and keeps the other observations", () => {
    expect(view.motor).toBe("running");
    expect(view.observations.find((o) => o.key === "motor")?.text).toContain("the motor pulley turns");
    expect(view.observations.map((o) => o.key)).toEqual([
      "symptom",
      "belt",
      "manual_troubleshooting",
      "start_procedure",
      "motor",
      "cartridge",
    ]);
  });

  it("shows only belt A as fitted, with its date", () => {
    const orders = view.candidates.map((x) => [x.id, x.order]);
    expect(orders).toEqual([
      ["belt-A", { status: "fitted", on: "2026-12-02" }],
      ["belt-B", undefined],
      ["belt-C", undefined],
    ]);
  });

  it("writes dates in words without a time zone", () => {
    expect(longDate("2026-11-30")).toBe("30 November 2026");
    expect(longDate("2026-12-01")).toBe("1 December 2026");
    expect(longDate("not a date")).toBe("not a date");
  });

  it("shows the outcome the case file records, and claims no speed", () => {
    expect(view.outcome).toContain("The platter turns again.");
    expect(view.outcome).not.toMatch(/rpm|speed/i);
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
