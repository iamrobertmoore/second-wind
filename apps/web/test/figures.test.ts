import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EWASTE, SAVING } from "../lib/figures";
import { repoRoot } from "../lib/spec-steps";

const sources = readFileSync(path.join(repoRoot(), "docs", "sources.md"), "utf8");

describe("the public figures", () => {
  it("match the e-waste figure in docs/sources.md", () => {
    expect(sources).toContain(`${EWASTE.generatedBillionKg} billion kg`);
    expect(sources).toContain(String(EWASTE.year));
    expect(sources).toContain(`${EWASTE.collectedPerCent} per cent`);
    expect(sources).toContain(EWASTE.source.name);
    expect(sources).toContain(EWASTE.source.url);
  });

  it("match the saving in docs/sources.md", () => {
    expect(sources).toContain(`GBP ${SAVING.newPriceGbp}`);
    expect(sources).toContain(SAVING.newItem);
    expect(sources).toContain(SAVING.newSeller);
    expect(sources).toContain(SAVING.readOn);
    expect(sources).toContain(`GBP ${SAVING.repairGbp}`);
    expect(sources).toContain(`GBP ${SAVING.deckGbp}`);
    expect(sources).toContain(`GBP ${SAVING.beltGbp}`);
    expect(sources).toContain(`GBP ${SAVING.savedGbp}`);
  });

  it("add up", () => {
    expect(Math.round((SAVING.deckGbp + SAVING.beltGbp) * 100) / 100).toBeCloseTo(34.74);
    expect(SAVING.newPriceGbp - SAVING.repairGbp).toBe(SAVING.savedGbp);
  });
});
