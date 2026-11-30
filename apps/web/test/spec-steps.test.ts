import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findRepairSteps, parseSteps, slug } from "../lib/spec-steps";

describe("repair steps", () => {
  it("reads ticked and unticked steps and ignores other lines", () => {
    const steps = parseSteps("# Tasks\n\n- [x] 1. Unplug it.\n  - [x] nested note\n- [ ] 2. Fit the belt.\ntext\n");
    expect(steps).toEqual([
      { done: true, text: "1. Unplug it." },
      { done: false, text: "2. Fit the belt." },
    ]);
  });

  it("names the spec folder from make and model", () => {
    expect(slug("Pioneer")).toBe("pioneer");
    expect(slug("PL-225")).toBe("pl-225");
  });

  it("returns nothing when no repair spec exists", () => {
    const root = mkdtempSync(path.join(tmpdir(), "sw-"));
    mkdirSync(path.join(root, ".kiro", "specs"), { recursive: true });
    expect(findRepairSteps("Pioneer", "PL-225", root)).toBeUndefined();
  });

  it("finds the steps of a repair spec for the device", () => {
    const root = mkdtempSync(path.join(tmpdir(), "sw-"));
    const dir = path.join(root, ".kiro", "specs", "repair-pioneer-pl-225-peb1060");
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "tasks.md"), "- [x] 1. Unplug.\n- [ ] 2. Belt.\n");
    const found = findRepairSteps("Pioneer", "PL-225", root);
    expect(found?.spec).toBe("repair-pioneer-pl-225-peb1060");
    expect(found?.steps.map((s) => s.done)).toEqual([true, false]);
  });
});
