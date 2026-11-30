import { describe, expect, it } from "vitest";
import { decide, resolveVariant } from "../src/index.js";
import type { Candidate, Part } from "../src/index.js";
import { beltA, beltB, beltC, pdg1012, peb1060, pl225, pyy1047, realPlate, sonyPsLx45p } from "./fixtures.js";

const withVoltage = (candidate: Candidate): Candidate => ({
  claims: { ...candidate.claims, ratedVolts: { min: 220, max: 240 } },
});
const inferred = resolveVariant(pl225, realPlate);
const unread = resolveVariant(pl225, {});

describe("the PL-225 belt", () => {
  it("fits belt A (claims PL-225 only) once the plate is read", () => {
    const result = decide({ device: pl225, variant: inferred, part: peb1060, candidate: withVoltage(beltA) });
    expect(result.verdict).toBe("fits");
    expect(result.variant.status).toBe("inferred");
    expect(result.checks.filter((c) => c.result === "skipped").map((c) => c.rule)).toEqual([
      "voltage",
      "connector",
      "dimension",
      "supply_source",
    ]);
  });

  it("fits belt B (claims PEB1060 only) once the plate is read", () => {
    const result = decide({ device: pl225, variant: inferred, part: peb1060, candidate: withVoltage(beltB) });
    expect(result.verdict).toBe("fits");
  });

  it("rejects belt C, a generic 195 mm belt with no claims, by the identity rule", () => {
    const result = decide({ device: pl225, variant: inferred, part: peb1060, candidate: withVoltage(beltC) });
    expect(result.verdict).toBe("does_not_fit");
    expect(result.checks.find((c) => c.rule === "identity")?.result).toBe("does_not_fit");
  });

  it("is unknown for belt A before the plate is read, even though the belt has no voltage check", () => {
    const result = decide({ device: pl225, variant: unread, part: peb1060, candidate: beltA });
    expect(result.verdict).toBe("unknown");
    expect(result.checks.find((c) => c.rule === "voltage")?.result).toBe("skipped");
  });

  it("fits belt A without any voltage claim, because the belt is mechanical", () => {
    const result = decide({ device: pl225, variant: inferred, part: peb1060, candidate: beltA });
    expect(result.verdict).toBe("fits");
    const voltage = result.checks.find((c) => c.rule === "voltage");
    expect(voltage?.result).toBe("skipped");
    expect(voltage?.summary).toBe("mechanical part: no electrical rating");
  });

  it("is unknown for an electrical part when the listing gives no voltage", () => {
    const result = decide({
      device: pl225,
      variant: inferred,
      part: pyy1047,
      candidate: { claims: { partNumbers: ["PYY1047"] } },
    });
    expect(result.verdict).toBe("unknown");
  });
});

describe("the Sony PS-LX45P", () => {
  it("does not fit a standalone revival", () => {
    const result = decide({ device: sonyPsLx45p, variant: resolveVariant(sonyPsLx45p, {}), candidate: beltA });
    expect(result.verdict).toBe("does_not_fit");
    expect(result.checks.find((c) => c.rule === "supply_source")?.citations[0]?.quote).toContain("HST-D3");
  });
});

describe("safety", () => {
  it("flags a safety-critical part as needing a qualified technician", () => {
    const cord: Part = pdg1012;
    const result = decide({
      device: pl225,
      variant: inferred,
      part: cord,
      candidate: { claims: { partNumbers: ["PDG1012"], ratedVolts: { min: 220, max: 240 } } },
    });
    expect(result.requiresTechnician).toBe(true);
  });

  it("does not flag an ordinary part", () => {
    const result = decide({ device: pl225, variant: inferred, part: peb1060, candidate: withVoltage(beltA) });
    expect(result.requiresTechnician).toBe(false);
  });
});
