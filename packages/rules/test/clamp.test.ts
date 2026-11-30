import { describe, expect, it } from "vitest";
import { clamp } from "../src/index.js";

describe("clamp", () => {
  it("brings a value above the range down to the maximum", () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });
});
