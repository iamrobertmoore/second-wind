import { describe, expect, it } from "vitest";
import { combine, requireEvidence } from "../src/index.js";
import { check } from "./fixtures.js";

describe("combining checks", () => {
  it("gives fits when every check fits", () => {
    expect(combine([check("fits"), check("fits", "identity")])).toBe("fits");
  });

  it("gives does_not_fit when one check fails and another is unknown", () => {
    expect(combine([check("unknown"), check("does_not_fit", "identity")])).toBe("does_not_fit");
  });

  it("gives unknown when a check is unknown and none fail", () => {
    expect(combine([check("fits"), check("unknown", "identity")])).toBe("unknown");
  });

  it("ignores skipped checks", () => {
    expect(combine([check("fits"), check("skipped", "dimension")])).toBe("fits");
  });

  it("gives unknown when there are no checks", () => {
    expect(combine([])).toBe("unknown");
  });

  it("gives unknown when every check is skipped", () => {
    expect(combine([check("skipped", "dimension")])).toBe("unknown");
  });
});

describe("evidence", () => {
  it("turns a fits check with no citation into unknown", () => {
    expect(requireEvidence(check("fits", "voltage", false)).result).toBe("unknown");
  });

  it("turns a does_not_fit check with a blank page into unknown", () => {
    const blank = check("does_not_fit");
    blank.citations = [{ manual: "ARP1722", page: " ", url: "https://www.manualslib.com/manual/3964171/Pioneer-Pl-225.html?page=2" }];
    expect(requireEvidence(blank).result).toBe("unknown");
  });

  it("leaves a cited fits check as fits", () => {
    expect(requireEvidence(check("fits")).result).toBe("fits");
  });

  it("leaves a skipped check without a citation as skipped", () => {
    expect(requireEvidence(check("skipped", "dimension", false)).result).toBe("skipped");
  });
});
