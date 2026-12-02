import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CASE_PHOTOS } from "../lib/data";
import { heroCase } from "../lib/home-case";
import { JUDGE_STEPS } from "../lib/judge-path";
import {
  observationLabel,
  observationText,
  skippedLine,
  stepCountLine,
  withoutSellerNote,
} from "../lib/owner-text";
import { plainText, richParts } from "../lib/rich-text";
import { findRepairSteps, repoRoot } from "../lib/spec-steps";
import { groupSteps } from "../lib/step-groups";

const hero = heroCase();
if (hero === undefined) throw new Error("no hero case");
const seen = hero.case.observed;
const textOf = (key: string): string => {
  const v = seen[key];
  return typeof v === "string" ? observationText(v) : "";
};

describe("the plate photo", () => {
  const plate = CASE_PHOTOS["pioneer-pl-225-unit-1"]?.plate;

  it("is the real photo, at its own shape, not a placeholder", () => {
    expect(plate?.placeholder).toBe(false);
    expect(plate?.src).toBe("/photos/pl-225-rating-plate.jpg");
    expect([plate?.width, plate?.height]).toEqual([1280, 340]);
    expect(existsSync(path.join(repoRoot(), "apps", "web", "public", "photos", "pl-225-rating-plate.jpg"))).toBe(true);
  });

  it("has a narrow file for phones, with the same alt text", () => {
    expect(plate?.narrow).toEqual({ src: "/photos/pl-225-rating-plate-narrow.jpg", width: 900, height: 528 });
    expect(existsSync(path.join(repoRoot(), "apps", "web", "public", "photos", "pl-225-rating-plate-narrow.jpg"))).toBe(true);
  });

  it("has alt text that names what the plate shows", () => {
    for (const word of ["PL-225", "220 to 240 V", "50 and 60 Hz", "2 W", "BEAB Approved", "no type code"]) {
      expect(plate?.alt, word).toContain(word);
    }
  });
});

describe("what was seen, in owner language", () => {
  it("labels every observation in sentence case", () => {
    expect(observationLabel("manual_troubleshooting")).toBe("Manual troubleshooting");
    expect(observationLabel("start_procedure")).toBe("How to start it");
    expect(observationLabel("approval_mark")).toBe("Approval mark");
    for (const key of Object.keys(seen)) expect(observationLabel(key), key).toMatch(/^[A-Z][a-z]*( [a-z]+)*$/);
  });

  it("names no photo file and uses no working shorthand", () => {
    for (const key of Object.keys(seen)) {
      expect(textOf(key), key).not.toMatch(/IMG_|payoff|UNKNOWN|strobe-disc/);
    }
  });

  it("writes the cartridge and the belt as plain sentences", () => {
    expect(textOf("cartridge")).toBe(
      "Not known. The video suggests exposed headshell leads, possibly no cartridge. It does not matter for the speed check.",
    );
    expect(textOf("belt")).toBe("Absent. No belt on the motor pulley or platter rim.");
  });

  it("keeps the motor sentence and spells the month out", () => {
    expect(textOf("motor")).toBe(
      "The motor pulley turns when the tonearm is moved inward (owner's video, 30 November 2026).",
    );
  });
});

describe("the evidence card's counted lines", () => {
  it("removes the seller sentence from a summary and leaves the rest", () => {
    const summary =
      "The listing claims neither part number PEB1060 nor model PL-225. A listing's claim is the seller's statement, not a measurement.";
    expect(withoutSellerNote(summary)).toBe("The listing claims neither part number PEB1060 nor model PL-225.");
  });

  it("leaves no seller sentence in any summary the page shows", () => {
    const shown = hero.view.candidates.flatMap((c) => c.verdict.checks.map((k) => withoutSellerNote(k.summary)));
    expect(shown.length).toBeGreaterThan(0);
    for (const s of shown) expect(s).not.toMatch(/seller/);
  });

  it("folds the skipped checks into one line, counted from the checks", () => {
    const checks = [
      { rule: "voltage", result: "skipped" },
      { rule: "identity", result: "fits" },
      { rule: "connector", result: "skipped" },
      { rule: "dimension", result: "skipped" },
      { rule: "supply_source", result: "skipped" },
    ];
    expect(skippedLine(checks)).toBe("4 checks skipped: the manual gives no rating, connector, size or power source");
    expect(skippedLine([{ rule: "dimension", result: "skipped" }])).toBe("1 check skipped: the manual gives no size");
  });

  it("never folds away a check that is not skipped", () => {
    expect(skippedLine([{ rule: "connector", result: "unknown" }])).toBe("");
  });

  it("folds four checks for every hero belt", () => {
    for (const cand of hero.view.candidates) {
      const rest = cand.verdict.checks.filter((c) => c.rule !== "identity");
      expect(skippedLine(rest), cand.id).toMatch(/^4 checks skipped: the manual gives no rating, connector, size or power source$/);
    }
  });

  it("counts the cards of the hero repair, and does not say done", () => {
    const repair = findRepairSteps("Pioneer", "PL-225");
    const cards = groupSteps(repair?.steps ?? []).groups.length;
    expect(cards).toBe(12);
    expect(stepCountLine(cards)).toContain("12 step cards");
    expect(stepCountLine(cards)).not.toMatch(/done/i);
  });
});

describe("the Kiro guide", () => {
  it("reads code names and https links, and nothing else", () => {
    expect(richParts("Open [the repo](https://example.org/x) and `power`.")).toEqual([
      { kind: "text", text: "Open " },
      { kind: "link", text: "the repo", href: "https://example.org/x" },
      { kind: "text", text: " and " },
      { kind: "code", text: "power" },
      { kind: "text", text: "." },
    ]);
    expect(richParts("[x](javascript:alert(1))")).toEqual([{ kind: "text", text: "[x](javascript:alert(1))" }]);
  });

  it("links the repository in step 1", () => {
    const first = richParts(JUDGE_STEPS[0]?.body ?? "");
    expect(first).toContainEqual({
      kind: "link",
      text: "Second Wind repository",
      href: "https://github.com/iamrobertmoore/second-wind",
    });
  });

  it("puts every path the guide names in code formatting", () => {
    const all = JUDGE_STEPS.flatMap((s) => richParts(s.body));
    const code = all.filter((p) => p.kind === "code").map((p) => p.text);
    expect(code).toEqual(expect.arrayContaining([".kiro", "power", "examples/plates"]));
    const prose = all
      .filter((p) => p.kind === "text")
      .map((p) => p.text)
      .join(" ");
    expect(prose).not.toMatch(/\.kiro|examples\/plates/);
  });

  it("has plain text with no markup left once read", () => {
    for (const s of JUDGE_STEPS) expect(plainText(s.body), s.title).not.toMatch(/[`\]]\(|`/);
  });

  it("is the one source for both pages", () => {
    const root = path.join(repoRoot(), "apps", "web", "app");
    for (const file of ["page.tsx", path.join("kiro", "page.tsx")]) {
      expect(readFileSync(path.join(root, file), "utf8"), file).toContain("<Rich text={s.body} />");
    }
  });
});
