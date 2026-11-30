import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CASE_FILES, CASE_PHOTOS, CASE_TARGETS, DEVICE_FILES, cases, devices, findDevice } from "../lib/data";
import { repoRoot } from "../lib/spec-steps";

const registry = path.join(repoRoot(), "packages", "registry");
const names = (folder: string): string[] =>
  readdirSync(path.join(registry, folder))
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""))
    .sort();

describe("registry data in the web app", () => {
  it("lists every device file in the registry folder", () => {
    expect(Object.keys(DEVICE_FILES).sort()).toEqual(names("devices"));
  });

  it("lists every case file in the registry folder", () => {
    expect(Object.keys(CASE_FILES).sort()).toEqual(names("cases"));
  });

  it("gives every case a device, a target part and photos", () => {
    for (const c of cases) {
      const device = findDevice(c.device.make, c.device.model);
      expect(device, c.case).toBeDefined();
      const target = CASE_TARGETS[c.case];
      expect(device?.parts.map((p) => p.partNumber), c.case).toContain(target);
      expect(CASE_PHOTOS[c.case]?.plate.alt.length, c.case).toBeGreaterThan(0);
      expect(CASE_PHOTOS[c.case]?.hero.alt.length, c.case).toBeGreaterThan(0);
    }
  });

  it("loads at least one device with variants", () => {
    expect(devices.some((d) => d.variants.length > 0)).toBe(true);
  });
});
