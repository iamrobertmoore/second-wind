import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RegistryError, rulesView, validateCase, validateDevice } from "../src/index.js";
import { loadCases, loadDevices } from "../src/load.js";

const devices = loadDevices();
const cases = loadCases();

function pl225(): Record<string, unknown> {
  return structuredClone(devices.get("pioneer-pl-225")) as unknown as Record<string, unknown>;
}

describe("every registry file", () => {
  it("loads all three device files and they all pass the schema", () => {
    expect([...devices.keys()]).toEqual(["pioneer-pl-225", "sony-ps-lx45p", "sony-ps-lx56"]);
  });

  it("loads the case file and it passes the schema", () => {
    expect([...cases.keys()]).toEqual(["case-pioneer-pl-225-unit-1"]);
  });

  it("names each device file after its make and model in lower case", () => {
    for (const [file, d] of devices) {
      expect(file).toBe(`${d.make}-${d.model}`.toLowerCase());
    }
  });

  it("fails loading and names the file when one file is invalid", () => {
    const dir = mkdtempSync(join(tmpdir(), "registry-"));
    try {
      writeFileSync(join(dir, "broken.json"), JSON.stringify({ make: "X" }));
      expect(() => loadDevices(dir)).toThrow(/broken\.json is invalid/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("the schema demands a citation for every fact", () => {
  it("rejects a variant without a citation", () => {
    const d = pl225();
    delete (d.variants as Record<string, unknown>[])[0]!.citation;
    expect(() => validateDevice(d)).toThrow(RegistryError);
  });

  it("rejects a part without a citation", () => {
    const d = pl225();
    delete (d.parts as Record<string, unknown>[])[0]!.citation;
    expect(() => validateDevice(d)).toThrow(/\/parts\/0/);
  });

  it("rejects a supply source without a citation", () => {
    const d = pl225();
    delete (d.supplySource as Record<string, unknown>).citation;
    expect(() => validateDevice(d)).toThrow(/\/supplySource/);
  });

  it("rejects a citation without a URL", () => {
    const d = pl225();
    const part = (d.parts as { citation: Record<string, unknown> }[])[0]!;
    delete part.citation.url;
    expect(() => validateDevice(d)).toThrow(RegistryError);
  });

  it("rejects a null page unless the citation is marked UNVERIFIED", () => {
    const d = pl225();
    const part = (d.parts as { citation: Record<string, unknown> }[])[0]!;
    part.citation.page = null;
    expect(() => validateDevice(d)).toThrow(RegistryError);
    part.citation.status = "UNVERIFIED: page not yet checked";
    expect(() => validateDevice(d)).not.toThrow();
  });

  it("accepts a fact with no citation only when it is marked UNVERIFIED", () => {
    const d = pl225();
    const src = d.supplySource as Record<string, unknown>;
    delete src.citation;
    src.status = "UNVERIFIED";
    expect(() => validateDevice(d)).not.toThrow();
  });

  it("rejects a supplied_from source that names no unit", () => {
    const d = pl225();
    (d.supplySource as Record<string, unknown>).kind = "supplied_from";
    expect(() => validateDevice(d)).toThrow(RegistryError);
  });
});

describe("the rules engine never sees an UNVERIFIED fact", () => {
  it("keeps the UNVERIFIED Sony PS-LX56 facts in the data", () => {
    const lx56 = devices.get("sony-ps-lx56")!;
    expect(lx56.variants).toHaveLength(1);
    expect(lx56.variants[0]!.citation!.status).toMatch(/^UNVERIFIED/);
    expect(lx56.supplySource.status).toBe("UNVERIFIED");
  });

  it("removes the UNVERIFIED Sony PS-LX56 variant and supply source from the rules view", () => {
    const view = rulesView(devices.get("sony-ps-lx56")!);
    expect(view.variants).toEqual([]);
    expect(view.supplySource).toBeUndefined();
  });

  it("passes every verified Pioneer PL-225 fact through unchanged", () => {
    const pl = devices.get("pioneer-pl-225")!;
    const view = rulesView(pl);
    expect(view.variants.map((v) => v.type)).toEqual(["WEM", "WB", "RD"]);
    expect(view.parts.map((p) => p.partNumber)).toEqual(["PEB1060", "PYY1047", "PDG1012"]);
    expect(view.supplySource).toEqual(pl.supplySource);
  });

  it("gives every fact in every rules view a citation with a page", () => {
    for (const d of devices.values()) {
      const view = rulesView(d);
      const facts = [...view.variants, ...view.parts, ...(view.supplySource ? [view.supplySource] : [])];
      for (const f of facts) {
        expect(f.citation.url).toMatch(/^https:\/\//);
        expect(Number.isInteger(f.citation.page)).toBe(true);
      }
    }
  });
});

describe("part kinds and today's facts", () => {
  it("marks the belt mechanical, and the motor assembly and the AC power cord electrical", () => {
    const parts = devices.get("pioneer-pl-225")!.parts;
    const kind = (n: string) => parts.find((p) => p.partNumber === n)!.kind;
    expect(kind("PEB1060")).toBe("mechanical");
    expect(kind("PYY1047")).toBe("electrical");
    expect(kind("PDG1012")).toBe("electrical");
  });

  it("rejects a part with no kind, or a kind that is not electrical or mechanical", () => {
    const d = pl225();
    delete (d.parts as Record<string, unknown>[])[0]!.kind;
    expect(() => validateDevice(d)).toThrow(/\/parts\/0/);
    (d.parts as Record<string, unknown>[])[0]!.kind = "magnetic";
    expect(() => validateDevice(d)).toThrow(/\/parts\/0\/kind/);
  });

  it("records the motor as running, and keeps the earlier observations", () => {
    const observed = cases.get("case-pioneer-pl-225-unit-1")!.observed;
    expect(observed.motor).toBe(
      "runs: the motor pulley turns when the tonearm is moved inward (owner's video, 30 Nov 2026)",
    );
    expect(Object.keys(observed)).toEqual([
      "symptom",
      "belt",
      "manual_troubleshooting",
      "start_procedure",
      "motor",
      "cartridge",
    ]);
  });

  it("records belt A as ordered on 2026-11-30, arriving 2026-12-01 to 2026-12-02", () => {
    const belts = cases.get("case-pioneer-pl-225-unit-1")!.candidate_parts;
    const a = belts.find((b) => b.id === "belt-A")!;
    expect(a.status).toBe("ordered");
    expect(a.status_date).toBe("2026-11-30");
    expect(a.expected_delivery).toEqual({ from: "2026-12-01", to: "2026-12-02" });
    expect(belts.filter((b) => b.status !== undefined).map((b) => b.id)).toEqual(["belt-A"]);
  });

  it("marks belts A, B and C mechanical, and keeps their claims", () => {
    const belts = cases.get("case-pioneer-pl-225-unit-1")!.candidate_parts;
    expect(belts.map((b) => [b.id, b.kind])).toEqual([
      ["belt-A", "mechanical"],
      ["belt-B", "mechanical"],
      ["belt-C", "mechanical"],
    ]);
    expect(belts[0]!.claims).toEqual({ models: ["PL-225"], part_numbers: [] });
    expect(belts[1]!.claims.part_numbers).toEqual(["PEB1060"]);
  });

  it("rejects a candidate with no kind, and a status with no date", () => {
    const base = structuredClone(cases.get("case-pioneer-pl-225-unit-1")!) as unknown as {
      candidate_parts: Record<string, unknown>[];
    };
    const noKind = structuredClone(base);
    delete noKind.candidate_parts[2]!.kind;
    expect(() => validateCase(noKind)).toThrow(/candidate_parts\/2/);
    const noDate = structuredClone(base);
    delete noDate.candidate_parts[0]!.status_date;
    expect(() => validateCase(noDate)).toThrow(/candidate_parts\/0/);
  });
});

describe("seed facts", () => {
  it("records exactly one procedure for the PL-225: attaching the platter belt, manual page 3", () => {
    const procedures = devices.get("pioneer-pl-225")!.procedures!;
    expect(procedures).toHaveLength(1);
    const p = procedures[0]!;
    expect(p.name).toBe("attaching platter belt");
    expect(p.citation).toEqual({
      manual: "PL-225 operating instructions",
      page: 3,
      url: "https://www.manualslib.com/manual/1861664/Pioneer-Pl-225.html?page=3",
    });
    expect(p.steps).toHaveLength(8);
    expect(p.steps[0]).toBe("Pull dust cover up and off of rear hinges.");
    expect(p.steps[6]).toContain("flat on the pulley, not twisted");
    expect(rulesView(devices.get("pioneer-pl-225")!).procedures).toEqual(procedures);
  });

  it("rejects a procedure without a citation or without steps, and keeps devices without procedures valid", () => {
    const d = pl225();
    delete (d.procedures as Record<string, unknown>[])[0]!.citation;
    expect(() => validateDevice(d)).toThrow(/\/procedures\/0/);
    const e = pl225();
    (e.procedures as Record<string, unknown>[])[0]!.steps = [];
    expect(() => validateDevice(e)).toThrow(/\/procedures\/0\/steps/);
    expect(devices.get("sony-ps-lx45p")!.procedures).toBeUndefined();
  });

  it("records the planned check of the PL-225 case", () => {
    expect(cases.get("case-pioneer-pl-225-unit-1")!.planned_check).toBe(
      "platter turns at 33 1/3 rpm and at 45 rpm; the matching ring of a 50 Hz strobe disc stands still under mains lighting",
    );
  });

  it("records the Sony PS-LX45P as supplied from the HST-D3 or HST-D4", () => {
    const src = rulesView(devices.get("sony-ps-lx45p")!).supplySource!;
    expect(src.kind).toBe("supplied_from");
    expect(src.units).toEqual(["HST-D3", "HST-D4"]);
    expect(src.citation.quote).toContain("Supplied from the HST-D3 or HST-D4");
  });

  it("marks the PL-225 AC power cord PDG1012 as safety-critical and the belt as not", () => {
    const parts = devices.get("pioneer-pl-225")!.parts;
    expect(parts.find((p) => p.partNumber === "PDG1012")!.safetyCritical).toBe(true);
    expect(parts.find((p) => p.partNumber === "PEB1060")!.safetyCritical).toBe(false);
  });

  it("infers type WB for the PL-225 case, with every inference step listed", () => {
    const c = cases.get("case-pioneer-pl-225-unit-1")!;
    expect(c.plate.type_code_printed).toBe(false);
    expect(c.variant_inference.status).toBe("inferred");
    expect(c.variant_inference.result).toBe("WB");
    const eliminated = c.variant_inference.steps.flatMap((s) => s.eliminates);
    const left = c.variant_inference.candidates.filter((t) => !eliminated.includes(t));
    expect(left).toEqual(["WB"]);
  });
});
