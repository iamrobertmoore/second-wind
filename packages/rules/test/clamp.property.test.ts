import { describe, it } from "vitest";
import fc from "fast-check";
import { clamp } from "../src/index.js";

describe("clamp properties", () => {
  it("always returns a value between the minimum and the maximum", () => {
    fc.assert(
      fc.property(
        fc.double({ noNaN: true }),
        fc.double({ noNaN: true }),
        fc.double({ noNaN: true }),
        (value, a, b) => {
          const min = Math.min(a, b);
          const max = Math.max(a, b);
          const result = clamp(value, min, max);
          return result >= min && result <= max;
        },
      ),
    );
  });
});
