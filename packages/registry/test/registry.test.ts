import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RegistryError, rulesView, validateDevice } from "../src/index.js";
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

describe("seed facts", () => {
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
