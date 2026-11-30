import { describe, it } from "vitest";
import fc from "fast-check";
import { combine, requireEvidence } from "../src/index.js";
import type { Check, Result, RuleName } from "../src/index.js";
import { check } from "./fixtures.js";

const rules: RuleName[] = ["voltage", "identity", "connector", "dimension", "supply_source"];

const checkArb = (results: Result[]) =>
  fc
    .record({ result: fc.constantFrom(...results), rule: fc.constantFrom(...rules) })
    .map(({ result, rule }) => check(result, rule));

describe("combining checks, properties", () => {
  it("unknown is never fits: an unknown with no does_not_fit always gives unknown", () => {
    fc.assert(
      fc.property(
        fc.array(checkArb(["fits", "unknown", "skipped"])),
        checkArb(["unknown"]),
        (others, unknown) => combine([...others, unknown]) === "unknown",
      ),
    );
  });

  it("one failure is enough: any does_not_fit gives does_not_fit", () => {
    fc.assert(
      fc.property(
        fc.array(checkArb(["fits", "unknown", "skipped", "does_not_fit"])),
        checkArb(["does_not_fit"]),
        (others, failure) => combine([...others, failure]) === "does_not_fit",
      ),
    );
  });

  it("order does not matter: shuffling the checks never changes the verdict", () => {
    fc.assert(
      fc.property(
        fc
          .array(checkArb(["fits", "unknown", "skipped", "does_not_fit"]))
          .chain((checks) =>
            fc.tuple(
              fc.constant(checks),
              fc.shuffledSubarray(checks, { minLength: checks.length, maxLength: checks.length }),
            ),
          ),
        ([checks, shuffled]) => combine(checks) === combine(shuffled),
      ),
    );
  });

  it("no evidence, no pass: removing every citation from a fits check makes it unknown", () => {
    fc.assert(
      fc.property(fc.constantFrom(...rules), (rule) => {
        const bare: Check = { ...check("fits", rule), citations: [] };
        return requireEvidence(bare).result === "unknown";
      }),
    );
  });
});
