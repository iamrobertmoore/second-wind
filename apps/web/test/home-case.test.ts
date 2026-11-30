import { decide, resolveVariant } from "@second-wind/rules";
import { describe, expect, it } from "vitest";
import { toRulesDevice } from "../lib/adapter";
import { candidateName, claimLine, heroCase, inventoryClaim, shortClaim } from "../lib/home-case";
import { findRepairSteps, splitStep } from "../lib/spec-steps";

describe("splitting a repair step", () => {
  it("separates the number, the body, the manual citation and the check", () => {
    const parts = splitStep(
      "5. Manual step 1 of 8: Pull dust cover up and off of rear hinges. Source: PL-225 operating instructions, page 3, https://www.manualslib.com/manual/1861664/Pioneer-Pl-225.html?page=3. Check: the step is done as the manual says.",
    );
    expect(parts).toEqual({
      n: 5,
      body: "Manual step 1 of 8: Pull dust cover up and off of rear hinges.",
      citation: {
        manual: "PL-225 operating instructions",
        page: "3",
        url: "https://www.manualslib.com/manual/1861664/Pioneer-Pl-225.html?page=3",
      },
      check: "the step is done as the manual says.",
    });
  });

  it("keeps a step with no citation whole, apart from its check", () => {
    expect(splitStep("13. Put every cover back. Do not plug in yet. Check: nothing is left over.")).toEqual({
      n: 13,
      body: "Put every cover back. Do not plug in yet.",
      check: "nothing is left over.",
    });
  });

  it("leaves a line with no number, source or check as the body", () => {
    expect(splitStep("Fit the belt.")).toEqual({ body: "Fit the belt." });
  });

  it("numbers every step of the PL-225 repair spec in order", () => {
    const repair = findRepairSteps("Pioneer", "PL-225");
    const numbers = repair?.steps.map((s) => splitStep(s.text).n) ?? [];
    expect(numbers.length).toBeGreaterThan(0);
    expect(numbers).toEqual(numbers.map((_, i) => i + 1));
  });
});

describe("the home page's hero case", () => {
  const hero = heroCase();
  if (hero === undefined) throw new Error("no hero case");

  it("names the candidates as the inventory shows them", () => {
    expect(hero.live.candidates.map((c) => c.name)).toEqual(["Belt A", "Belt B", "Generic belt C"]);
    expect(candidateName({ id: "x-D", listing: "  generic thing" }, "Belt")).toBe("Generic belt D");
  });

  it("says what each listing claims", () => {
    expect(claimLine({ models: [], partNumbers: [] })).toBe("Claims no model and no part number");
    expect(claimLine({ models: ["PL-225"], partNumbers: [] })).toBe("Claims model PL-225");
    expect(claimLine({ models: ["A", "B", "C", "D"], partNumbers: ["P1"] })).toBe("Claims model A, B, C and more; part P1");
  });

  it("says what each listing claims on a phone, in a few words", () => {
    expect(shortClaim({ models: ["PL-225"], partNumbers: [] })).toBe("Listed for PL-225");
    expect(shortClaim({ models: [], partNumbers: ["PEB1060"] })).toBe("Part PEB1060");
    expect(shortClaim({ models: [], partNumbers: [] })).toBe("No model or part number");
    expect(shortClaim({ models: ["A", "B", "C"], partNumbers: [] })).toBe("Listed for A +2");
    expect(shortClaim({ models: ["A", "B", "C"], partNumbers: ["P1"] })).toBe("Part P1");
  });

  it("gives every belt in the live check a short claim, never blank", () => {
    const hero = heroCase();
    expect(hero?.live.candidates.map((c) => c.shortClaim)).toEqual([
      "Listed for PL-225",
      "Part PEB1060",
      "No model or part number",
    ]);
  });

  it("says what each listing claims in the parts panel, in one short line", () => {
    expect(inventoryClaim({ models: [], partNumbers: [] })).toBe("No model, no part number");
    expect(inventoryClaim({ models: ["PL-225"], partNumbers: [] })).toBe("Model PL-225");
    expect(inventoryClaim({ models: ["A", "B", "C"], partNumbers: ["P1"] })).toBe("Model A and 2 more; part P1");
  });

  it("gives the browser the same verdicts the evidence card shows", () => {
    const { device, parts } = toRulesDevice(hero.live.device);
    const part = parts.find((p) => p.partNumber === hero.live.partNumber);
    const variant = resolveVariant(device, hero.live.plate);
    const verdicts = hero.live.candidates.map((c) =>
      part ? decide({ device, variant, part, candidate: c.candidate }).verdict : "no part",
    );
    expect(verdicts).toEqual(hero.view.candidates.map((c) => c.verdict.verdict));
    expect(verdicts).toEqual(["fits", "fits", "does_not_fit"]);
  });

  it("is unknown, never fits, when the plate has not been read", () => {
    const { device, parts } = toRulesDevice(hero.live.device);
    const part = parts.find((p) => p.partNumber === hero.live.partNumber);
    const beltA = hero.live.candidates[0];
    if (!part || !beltA) throw new Error("missing part or candidate");
    const verdict = decide({ device, variant: resolveVariant(device, {}), part, candidate: beltA.candidate });
    expect(verdict.verdict).toBe("unknown");
  });

  it("can be handed to a client component as plain JSON", () => {
    expect(JSON.parse(JSON.stringify(hero.live))).toEqual(hero.live);
  });
});
