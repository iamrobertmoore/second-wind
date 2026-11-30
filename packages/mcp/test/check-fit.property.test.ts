import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fc from "fast-check";
import { loadDevices } from "@second-wind/registry/load";
import { decide, resolveVariant } from "@second-wind/rules";
import type { Candidate } from "@second-wind/rules";
import { Catalogue } from "../src/catalogue.js";
import { connect } from "./helpers.js";

type Session = Awaited<ReturnType<typeof connect>>;
let s: Session;
beforeAll(async () => {
  s = await connect();
});
afterAll(async () => {
  await s.close();
});

const entry = new Catalogue(loadDevices().values()).find("Pioneer", "PL-225")!;
const belt = entry.parts.find((p) => p.partNumber === "PEB1060")!;

const text = fc.oneof(
  fc.constantFrom("PL-225", "pl225", "PEB1060", "peb 1060", "PL-223", "PDG1012"),
  fc.string({ maxLength: 8 }),
);
const volts = fc
  .tuple(fc.integer({ min: 0, max: 300 }), fc.integer({ min: 0, max: 300 }))
  .map(([a, b]) => ({ min: Math.min(a, b), max: Math.max(a, b) }));
const claims = fc.record(
  {
    models: fc.array(text, { maxLength: 3 }),
    part_numbers: fc.array(text, { maxLength: 3 }),
    rated_volts: volts,
    connector: fc.record({ type: text }, { requiredKeys: ["type"] }),
    dimensions: fc.array(fc.record({ name: fc.constantFrom("length", "width"), value: fc.integer({ min: 1, max: 500 }) }), {
      maxLength: 2,
    }),
  },
  { requiredKeys: [] },
);

describe("check_fit passes the rules engine's verdict on unchanged", () => {
  it("returns exactly what the rules engine returns, for any listing claims and any type code", async () => {
    await fc.assert(
      fc.asyncProperty(claims, fc.constantFrom("WB", "WEM", "RD", "ZZ"), async (input, typeCode) => {
        const candidate: Candidate = {
          claims: {
            ...(input.models && { models: input.models }),
            ...(input.part_numbers && { partNumbers: input.part_numbers }),
            ...(input.rated_volts && { ratedVolts: input.rated_volts }),
            ...(input.connector && { connector: input.connector }),
            ...(input.dimensions && { dimensions: input.dimensions }),
          },
        };
        const expected = decide({
          device: entry.device,
          variant: resolveVariant(entry.device, { printedTypeCode: typeCode }),
          part: belt,
          candidate,
        });
        const reply = await s.call("check_fit", {
          make: "Pioneer",
          model: "PL-225",
          type_code: typeCode,
          candidate: { part: "PEB1060", ...input },
        });
        expect(reply.isError).toBe(false);
        expect(reply.data["verdict"]).toEqual(JSON.parse(JSON.stringify(expected)));
      }),
      { numRuns: 100 },
    );
  });

  it("never says fits for a type code that is not in the variant table", async () => {
    await fc.assert(
      fc.asyncProperty(claims, async (input) => {
        const reply = await s.call("check_fit", {
          make: "Pioneer",
          model: "PL-225",
          type_code: "ZZ",
          candidate: { part: "PEB1060", ...input },
        });
        expect(reply.data["verdict"].verdict).not.toBe("fits");
      }),
      { numRuns: 50 },
    );
  });
});
