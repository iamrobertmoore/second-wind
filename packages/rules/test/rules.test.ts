import { describe, expect, it } from "vitest";
import { connector, dimension, identity, resolveVariant, supplySource, voltage } from "../src/index.js";
import type { Candidate, FitContext, Part } from "../src/index.js";
import {
  beltA,
  beltB,
  beltC,
  pdg1012,
  peb1060,
  pl225,
  pyy1047,
  realPlate,
  sonyPsLx45p,
} from "./fixtures.js";

const wb = resolveVariant(pl225, { printedTypeCode: "WB" });
const inferred = resolveVariant(pl225, realPlate);
const unread = resolveVariant(pl225, {});

const ctx = (
  candidate: Candidate,
  part: Part | undefined = peb1060,
  variant = wb,
): FitContext => ({ device: pl225, variant, part, candidate });

describe("voltage rule", () => {
  // The motor is an electrical part, so these keep the original voltage behaviour.
  const motor = (candidate: Candidate, variant = wb) => ctx(candidate, pyy1047, variant);

  it("fits when the listing covers 220 to 240 V", () => {
    const result = voltage(motor({ claims: { ratedVolts: { min: 220, max: 240 } } }));
    expect(result.result).toBe("fits");
    expect(result.citations[0]?.manual).toBe("ARP1722");
  });

  it("names both ranges of a dual-voltage type, and needs a part to cover the whole span", () => {
    const rd = resolveVariant(pl225, { printedTypeCode: "RD" });
    const result = voltage(motor({ claims: { ratedVolts: { min: 220, max: 240 } } }, rd));
    expect(result.result).toBe("does_not_fit");
    expect(result.summary).toContain("runs on 110 to 127 V or 220 to 240 V, so a part must cover 110 to 240 V");
  });

  it("treats a mains cord's rating as a ceiling: a 220 to 240 V cord fits the export type RD too", () => {
    const rd = resolveVariant(pl225, { printedTypeCode: "RD" });
    const cord = (candidate: Candidate, variant = wb) => ctx(candidate, pdg1012, variant);
    const rated = { claims: { ratedVolts: { min: 220, max: 240 } } };
    expect(voltage(cord(rated, rd)).result).toBe("fits");
    expect(voltage(cord(rated)).result).toBe("fits");
    expect(voltage(cord(rated, rd)).summary).toContain("rated for the most it can carry");
    expect(voltage(cord({ claims: { ratedVolts: { min: 100, max: 125 } } })).result).toBe("does_not_fit");
  });

  it("does not fit a 120 V part on type WB", () => {
    expect(voltage(motor({ claims: { ratedVolts: { min: 120, max: 120 } } })).result).toBe("does_not_fit");
  });

  it("is unknown when the listing gives no rating", () => {
    expect(voltage(motor(beltA)).result).toBe("unknown");
  });

  it("is unknown before the plate has been read, and asks for a photograph", () => {
    const result = voltage(motor({ claims: { ratedVolts: { min: 220, max: 240 } } }, unread));
    expect(result.result).toBe("unknown");
    expect(result.summary).toContain("Photograph the rating plate");
  });

  it("says inferred from the plate, not printed, for an inferred variant", () => {
    const result = voltage(motor({ claims: { ratedVolts: { min: 220, max: 240 } } }, inferred));
    expect(result.summary).toContain("inferred from the plate");
    expect(result.summary).not.toContain("printed");
  });

  it("treats a part with no kind as electrical", () => {
    const unlabelled: Part = { ...pyy1047 };
    delete unlabelled.kind;
    expect(voltage(ctx(beltA, unlabelled)).result).toBe("unknown");
  });

  it("is skipped for the mechanical belt, with its reason", () => {
    const result = voltage(ctx(beltA));
    expect(result.result).toBe("skipped");
    expect(result.summary).toBe("mechanical part: no electrical rating");
  });

  it("is skipped for a mechanical belt even before the plate is read", () => {
    expect(voltage(ctx(beltA, peb1060, unread)).result).toBe("skipped");
  });

  it("uses the listing's mechanical label only when the manual lists no part", () => {
    const mechanical: Candidate = { kind: "mechanical", claims: {} };
    expect(voltage({ device: pl225, variant: wb, candidate: mechanical }).result).toBe("skipped");
  });

  it("does not let a listing label the mains cord mechanical", () => {
    const cord = voltage(ctx({ kind: "mechanical", claims: {} }, pdg1012));
    expect(cord.result).toBe("unknown");
  });
});

describe("identity rule", () => {
  it("fits belt A on the exact model claim and says so", () => {
    const result = identity(ctx(beltA));
    expect(result.result).toBe("fits");
    expect(result.summary).toContain("model PL-225");
    expect(result.summary).toContain("seller's statement");
  });

  it("fits belt B on the part number claim and says so", () => {
    const result = identity(ctx(beltB));
    expect(result.result).toBe("fits");
    expect(result.summary).toContain("part number PEB1060");
  });

  it("does not fit belt C, a generic belt with no claims", () => {
    const result = identity(ctx(beltC));
    expect(result.result).toBe("does_not_fit");
    expect(result.citations[0]?.manual).toBe("ARP1552");
    expect(result.citations[0]?.quote).toBe("6 PEB1060 Belt");
  });

  it("is skipped when the manual lists no part", () => {
    expect(identity({ device: pl225, variant: wb, candidate: beltA }).result).toBe("skipped");
  });
});

describe("connector rule", () => {
  const part: Part = { ...peb1060, connector: { type: "Spade", pins: 2 } };

  it("is skipped when the manual gives no connector", () => {
    expect(connector(ctx(beltA)).result).toBe("skipped");
  });

  it("is unknown when the listing gives no connector", () => {
    expect(connector(ctx(beltA, part)).result).toBe("unknown");
  });

  it("is unknown when the listing gives no pin count", () => {
    expect(connector(ctx({ claims: { connector: { type: "spade" } } }, part)).result).toBe("unknown");
  });

  it("fits when type and pins are equal", () => {
    expect(connector(ctx({ claims: { connector: { type: "SPADE", pins: 2 } } }, part)).result).toBe("fits");
  });

  it("does not fit when the pin count differs", () => {
    expect(connector(ctx({ claims: { connector: { type: "spade", pins: 3 } } }, part)).result).toBe("does_not_fit");
  });

  it("does not fit when the type differs", () => {
    expect(connector(ctx({ claims: { connector: { type: "jack", pins: 2 } } }, part)).result).toBe("does_not_fit");
  });
});

describe("dimension rule", () => {
  const part: Part = {
    ...peb1060,
    dimensions: [{ name: "length", value: 195, tolerance: 2, unit: "mm" }],
  };

  it("is skipped when the manual gives no dimension, even if the listing does", () => {
    expect(dimension(ctx(beltC)).result).toBe("skipped");
  });

  it("fits inside the tolerance", () => {
    expect(dimension(ctx({ claims: { dimensions: [{ name: "Length", value: 197 }] } }, part)).result).toBe("fits");
  });

  it("does not fit outside the tolerance", () => {
    expect(dimension(ctx({ claims: { dimensions: [{ name: "length", value: 198 }] } }, part)).result).toBe("does_not_fit");
  });

  it("is unknown when the listing omits the dimension", () => {
    expect(dimension(ctx(beltA, part)).result).toBe("unknown");
  });
});

describe("supply source rule", () => {
  it("does not fit a standalone Sony PS-LX45P and cites the manual quote", () => {
    const result = supplySource({
      device: sonyPsLx45p,
      variant: unread,
      candidate: beltA,
    });
    expect(result.result).toBe("does_not_fit");
    expect(result.citations[0]?.quote).toBe("Power requirements Supplied from the HST-D3 or HST-D4");
  });

  it("is skipped for a device the manual says is self-powered", () => {
    expect(supplySource(ctx(beltA)).result).toBe("skipped");
  });
});
