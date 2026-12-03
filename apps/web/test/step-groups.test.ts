import { describe, expect, it } from "vitest";
import { heroCase, citationLabel, identityCitation, newPartView } from "../lib/home-case";
import { applySkipped, findRepairSteps } from "../lib/spec-steps";
import { classify, groupSteps } from "../lib/step-groups";

const repair = findRepairSteps("Pioneer", "PL-225");
if (repair === undefined) throw new Error("no repair spec");
const { groups, run } = groupSteps(repair.steps);

describe("grouping the repair into drawn panels", () => {
  it("makes twelve panels in the order of the repair, so two and three columns both fill", () => {
    expect(groups.map((g) => g.move)).toEqual([
      "unplug",
      "variant",
      "part",
      "dimensions",
      "lift",
      "turn",
      "rim",
      "loop",
      "lower",
      "release",
      "plug",
      "try",
    ]);
    expect(groups.map((g) => g.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(groups.length % 6).toBe(0);
  });

  it("gives every panel a drawing, including the plate, part and size checks", () => {
    for (const g of groups) expect(g.drawing, g.title).toBe(g.move);
    expect(groups.filter((g) => g.pureCheck).map((g) => g.move)).toEqual(["variant", "part", "dimensions"]);
  });

  it("keeps panel 4 as the dimensions step, which says UNKNOWN", () => {
    expect(groups[3]?.move).toBe("dimensions");
    expect(groups[3]?.lines[0]?.body).toContain("UNKNOWN");
  });

  it("puts the thumb and the finger in one panel", () => {
    expect(groups[7]?.lines).toHaveLength(2);
  });

  it("splits the last moves: mat, put back and plug in, then try it", () => {
    expect(groups[10]?.lines).toHaveLength(3);
    expect(groups[11]?.lines).toHaveLength(2);
    expect(groups[11]?.lines[0]?.body).toMatch(/^Try it/);
  });

  it("keeps every line of the spec exactly once", () => {
    expect(groups.flatMap((g) => g.lines)).toHaveLength(repair.steps.length);
  });

  it("cites the manual page once for the run, not on each step", () => {
    expect(run).toMatchObject({ manual: "PL-225 operating instructions", page: "3" });
    const withSource = repair.steps.filter((s) => s.text.includes("Source:"));
    expect(withSource).toHaveLength(1);
  });

  it("gives each manual step its own observable check", () => {
    const manual = groups.flatMap((g) => g.lines).filter((l) => /^Manual step \d of 8/.test(l.body));
    expect(manual).toHaveLength(8);
    const checks = manual.map((l) => l.check ?? "");
    expect(new Set(checks).size).toBe(8);
    for (const c of checks) expect(c).not.toMatch(/the step is done as the manual says/i);
    expect(checks.join(" ")).toContain("the belt sits in the groove all the way round");
    expect(checks.join(" ")).toContain("the loop is on your finger");
  });

  it("marks the belt panels, and no others, as carrying the new part", () => {
    expect(groups.filter((g) => g.belt).map((g) => g.move)).toEqual(["part", "rim", "loop", "release"]);
  });
});

describe("classifying a step line", () => {
  it("reads the manual's own step numbers", () => {
    expect(classify("Manual step 7 of 8: Release belt onto pulley")).toBe("release");
    expect(classify("Manual step 5 of 8: Insert forefinger")).toBe("loop");
  });

  it("leaves a line it does not know as its own panel without a drawing", () => {
    expect(classify("Do something else.")).toBe("other");
    const out = groupSteps([
      { done: false, text: "1. Do something else. Check: it is done." },
      { done: false, text: "2. Do another thing." },
    ]);
    expect(out.groups).toHaveLength(2);
    expect(out.groups.every((g) => g.drawing === undefined)).toBe(true);
  });
});

describe("the new part in the steps", () => {
  const hero = heroCase();
  if (hero === undefined) throw new Error("no hero case");

  it("is the belt that passed the fit rules, with the parts list page", () => {
    const part = newPartView(hero.view);
    expect(part).toMatchObject({ name: "belt", number: "PEB1060", result: "fits" });
    expect(part?.citation).toMatchObject({ manual: "ARP1552", page: "6" });
    expect(part ? citationLabel(part.citation, part.number) : "").toBe("PEB1060, ARP1552 parts list, page 6");
  });

  it("is not shown when no listing fits", () => {
    const none = { ...hero.view, candidates: hero.view.candidates.filter((c) => c.verdict.verdict !== "fits") };
    expect(newPartView(none)).toBeUndefined();
  });

  it("gives every inventory row a manual citation, including the rejected belt", () => {
    for (const c of hero.view.candidates) {
      expect(identityCitation(c.verdict), c.id).toMatchObject({ manual: "ARP1552", page: "6" });
    }
  });
});

describe("the finished repair", () => {
  const hero = heroCase()!;
  const steps = applySkipped(repair.steps, hero.case.skipped_steps);
  const done = groupSteps(steps).groups;

  it("ticks tasks only on a case that records an outcome", () => {
    expect(repair.steps.some((s) => s.done)).toBe(true);
    expect(hero.view.outcome).toBeDefined();
  });

  it("marks the dust cover and the mat as not needed, with the reason, and not as done", () => {
    const skipped = steps.filter((s) => s.skipped !== undefined);
    expect(skipped.map((s) => s.done)).toEqual([false, false]);
    expect(skipped.map((s) => s.skipped)).toEqual(["This deck has no dust cover.", "This deck has no platter mat."]);
  });

  it("closes every panel once each task is ticked or not needed", () => {
    expect(done.every((g) => g.done)).toBe(true);
  });
});
