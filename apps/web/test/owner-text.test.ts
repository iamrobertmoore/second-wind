import { describe, expect, it } from "vitest";
import { heroCase, ownerContext } from "../lib/home-case";
import { ownerText } from "../lib/owner-text";
import type { OwnerContext } from "../lib/owner-text";
import { findRepairSteps } from "../lib/spec-steps";
import { groupSteps } from "../lib/step-groups";

const ctx: OwnerContext = { part: "belt", model: "PL-225", names: { "belt-A": "Belt A", "belt-C": "Generic belt C" } };

describe("owner text", () => {
  it("says the variant worked out from your plate, with no spec file name", () => {
    const text = ownerText(
      "Check the plate on your device. It must match the variant in requirements.md: type WB, inferred from the plate.",
      ctx,
    );
    expect(text).toContain("the variant worked out from your plate (type WB)");
    expect(text).not.toContain("requirements.md");
  });

  it("says the belt you ordered, listed as fitting the model, with no internal id", () => {
    const text = ownerText(
      "Get the part: the accepted listing belt-A. The rules accepted it because it claims model PL-225.",
      ctx,
    );
    expect(text).toContain("the belt you ordered (listed as fitting the PL-225)");
    expect(text).not.toContain("belt-A");
  });

  it("rewrites the check for the listing", () => {
    expect(ownerText("Check: the listing you order is belt-A and it names model PL-225.", ctx)).toBe(
      "Check: the belt you order is listed as fitting the PL-225.",
    );
  });

  it("does not claim a fit by model when the listing did not claim the model", () => {
    const text = ownerText("Get the part: the accepted listing belt-A. It claims part number PEB1060.", ctx);
    expect(text).toContain("the belt you ordered.");
    expect(text).not.toContain("fitting");
  });

  it("names any other candidate by its site name", () => {
    expect(ownerText("The rules rejected belt-C.", ctx)).toBe("The rules rejected Generic belt C.");
  });

  it("leaves text without a spec word unchanged", () => {
    expect(ownerText("Lift the platter straight up off the spindle.", ctx)).toBe(
      "Lift the platter straight up off the spindle.",
    );
  });
});

describe("the real PL-225 repair, as the owner reads it", () => {
  const repair = findRepairSteps("Pioneer", "PL-225");
  const hero = heroCase();
  if (repair === undefined || hero === undefined) throw new Error("no repair or hero case");
  const owner = ownerContext(hero.view);
  const shown = groupSteps(repair.steps)
    .groups.flatMap((g) => g.lines)
    .flatMap((l) => [ownerText(l.body, owner), l.check === undefined ? "" : ownerText(l.check, owner)])
    .join("\n");

  it("names no spec file and no candidate id", () => {
    expect(shown).not.toMatch(/\.md\b/);
    expect(shown).not.toMatch(/\bbelt-[A-Z]\b/);
  });

  it("carries both owner phrases", () => {
    expect(shown).toContain("the variant worked out from your plate (type WB)");
    expect(shown).toContain("the belt you ordered (listed as fitting the PL-225)");
  });

  it("builds the context from the case", () => {
    expect(owner).toMatchObject({ part: "belt", model: "PL-225" });
    expect(owner.names["belt-A"]).toBe("Belt A");
  });
});
