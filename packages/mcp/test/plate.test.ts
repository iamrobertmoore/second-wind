import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fc from "fast-check";
import { loadCases, loadDevices } from "@second-wind/registry/load";
import { resolveVariant } from "@second-wind/rules";
import type { PlateEvidence } from "@second-wind/rules";
import { Catalogue } from "../src/catalogue.js";
import { connect } from "./helpers.js";

type Session = Awaited<ReturnType<typeof connect>>;
let s: Session;
beforeAll(async () => {
  s = await connect();
});
afterAll(async () => {
  await s.close();
});

const PL225 = { make: "Pioneer", model: "PL-225" };
const realCase = loadCases().get("case-pioneer-pl-225-unit-1")!;

/** The real plate, read from the case file: 220-240V~, 50, 60Hz, BEAB Approved, no type letters. */
function realPlate() {
  const printed = realCase.plate.printed;
  const volts = /(\d+)\s*-\s*(\d+)\s*V/.exec(printed["supply"] ?? "")!;
  const hz = /(\d+)\D+(\d+)\s*Hz/.exec(printed["frequency"] ?? "")!;
  expect(printed["approval_mark"]).toContain("BEAB");
  return {
    supply_volts: { min: Number(volts[1]), max: Number(volts[2]) },
    frequency_hz: { min: Number(hz[1]), max: Number(hz[2]) },
    approval_marks: [{ mark: "BEAB", market: "United Kingdom" }],
  };
}

type Step = { kind: string; evidence: string; removed: string[]; remaining: string[]; citation: { manual: string; page: string } };

describe("lookup_variant with the real plate", () => {
  it("infers WB in two steps, each with its evidence and the manual page", async () => {
    expect(realCase.plate.type_code_printed).toBe(false);
    const r = await s.call("lookup_variant", { ...PL225, plate: realPlate() });
    expect(r.isError).toBe(false);
    expect(r.data["status"]).toBe("resolved");
    expect(r.data["variant_status"]).toBe("inferred");
    expect(r.data["variant"].typeCode).toBe("WB");
    expect(r.data["types_left"]).toEqual(["WB"]);
    const steps = r.data["steps"] as Step[];
    expect(steps).toHaveLength(2);
    expect(steps.map((x) => [x.kind, x.removed, x.remaining])).toEqual([
      ["supply_range", ["RD"], ["WEM", "WB"]],
      ["approval_mark", ["WEM"], ["WB"]],
    ]);
    expect(steps[0]!.evidence).toBe("The plate prints one supply range, 220 to 240 V. A dual-voltage type's plate prints both of its ranges.");
    expect(steps[1]!.evidence).toContain("BEAB");
    expect(steps.every((x) => x.citation.manual === "ARP1722" && x.citation.page === "2")).toBe(true);
    expect(realCase.variant_inference.result).toBe("WB");
  });

  it("records the printed frequency and says it removed no type", async () => {
    const r = await s.call("lookup_variant", { ...PL225, plate: realPlate() });
    expect(r.data["plate_read"].frequency_hz).toEqual({ min: 50, max: 60 });
    expect(r.data["plate_read"].frequency_used).toBe(false);
    expect(r.data["notes"].join(" ")).toContain("removes no type");
  });

  it("stays unknown with the types left when there is no approval mark", async () => {
    const r = await s.call("lookup_variant", { ...PL225, plate: { supply_volts: { min: 220, max: 240 } } });
    expect(r.data["variant_status"]).toBe("unknown");
    expect(r.data["variant"]).toBeUndefined();
    expect(r.data["types_left"]).toEqual(["WEM", "WB"]);
    expect(r.data["steps"]).toHaveLength(1);
    expect(r.data["notes"].join(" ")).toContain("WEM, WB");
  });

  it("infers the export type RD from a plate that prints both of its ranges", async () => {
    const r = await s.call("lookup_variant", {
      ...PL225,
      plate: { supply_ranges: [{ min: 110, max: 127 }, { min: 220, max: 240 }] },
    });
    expect(r.data["variant_status"]).toBe("inferred");
    expect(r.data["variant"].type_code ?? r.data["variant"].typeCode).toBe("RD");
  });

  it("is unknown and names every type when the plate gives nothing", async () => {
    const r = await s.call("lookup_variant", { ...PL225, plate: {} });
    expect(r.data["variant_status"]).toBe("unknown");
    expect(r.data["steps"]).toEqual([]);
    expect(r.data["types_left"]).toEqual(["WEM", "WB", "RD"]);
  });

  it("confirms a printed type code, with no steps, and says a given plate was not used", async () => {
    const r = await s.call("lookup_variant", { ...PL225, type_code: "wb", plate: realPlate() });
    expect(r.data["status"]).toBe("found");
    expect(r.data["variant_status"]).toBe("confirmed");
    expect(r.data["steps"]).toEqual([]);
    expect(r.data["notes"].join(" ")).toContain("plate evidence was not used");
  });
});

describe("check_fit with the real plate", () => {
  const belt = (id: string) => {
    const b = realCase.candidate_parts.find((x) => x.id === id)!;
    return {
      part: "PEB1060",
      kind: b.kind,
      models: b.claims.models,
      part_numbers: b.claims.part_numbers,
    };
  };
  const run = (id: string) => s.call("check_fit", { ...PL225, plate: realPlate(), candidate: belt(id) });

  it("fits belt A (claims PL-225, mechanical), with the voltage check skipped", async () => {
    const r = await run("belt-A");
    expect(r.data["verdict"].verdict).toBe("fits");
    expect(r.data["variant_status"]).toBe("inferred");
    expect(r.data["verdict"].variant.status).toBe("inferred");
    expect(r.data["verdict"].variant.steps).toHaveLength(2);
    const voltage = r.data["verdict"].checks.find((c: { rule: string }) => c.rule === "voltage");
    expect(voltage.result).toBe("skipped");
    expect(voltage.summary).toBe("mechanical part: no electrical rating");
  });

  it("fits belt B (claims PEB1060, mechanical)", async () => {
    expect((await run("belt-B")).data["verdict"].verdict).toBe("fits");
  });

  it("does not fit belt C (generic, no claims), by the identity rule", async () => {
    const r = await run("belt-C");
    expect(r.data["verdict"].verdict).toBe("does_not_fit");
    const identity = r.data["verdict"].checks.find((c: { rule: string }) => c.rule === "identity");
    expect(identity.result).toBe("does_not_fit");
    expect(identity.citations[0].manual).toBe("ARP1552");
  });

  it("is never fits when the plate leaves more than one type", async () => {
    const r = await s.call("check_fit", {
      ...PL225,
      plate: { supply_volts: { min: 220, max: 240 } },
      candidate: belt("belt-A"),
    });
    expect(r.data["verdict"].variant.status).toBe("unknown");
    expect(r.data["verdict"].verdict).toBe("unknown");
    expect(r.data["types_left"]).toEqual(["WEM", "WB"]);
  });

  it("is never fits when no plate and no type code is given", async () => {
    const r = await s.call("check_fit", { ...PL225, plate: {}, candidate: belt("belt-A") });
    expect(r.data["verdict"].verdict).toBe("unknown");
  });
});

describe("plate inference through the tool equals the rules engine", () => {
  const entry = new Catalogue(loadDevices().values()).find("Pioneer", "PL-225")!;
  const plateArb = fc.record(
    {
      supply_volts: fc.constantFrom({ min: 220, max: 240 }, { min: 110, max: 127 }, { min: 230, max: 230 }, { min: 100, max: 250 }),
      frequency_hz: fc.constantFrom({ min: 50, max: 50 }, { min: 50, max: 60 }),
      approval_marks: fc.array(
        fc.constantFrom(
          { mark: "BEAB", market: "United Kingdom" },
          { mark: "CE", market: "European continent" },
          { mark: "XX", market: "Nowhere" },
        ),
        { maxLength: 2 },
      ),
    },
    { requiredKeys: [] },
  );

  it("returns the same status, type and steps as resolveVariant for any plate evidence", async () => {
    await fc.assert(
      fc.asyncProperty(plateArb, async (plate) => {
        const evidence: PlateEvidence = {
          ...(plate.supply_volts && { printedSupplyVolts: plate.supply_volts }),
          ...(plate.approval_marks && plate.approval_marks.length > 0 && { approvalMarks: plate.approval_marks }),
        };
        const expected = resolveVariant(entry.device, evidence);
        const reply = await s.call("lookup_variant", { ...PL225, plate });
        expect(reply.data["variant_status"]).toBe(expected.status);
        expect(reply.data["variant"]?.typeCode).toBe(expected.variant?.typeCode);
        expect(reply.data["steps"]).toEqual(JSON.parse(JSON.stringify(expected.steps)));
      }),
      { numRuns: 60 },
    );
  });
});
