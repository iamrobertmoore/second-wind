import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { decide, resolveVariant } from "@second-wind/rules";
import type { Candidate, Part } from "@second-wind/rules";
import { Catalogue } from "../catalogue.js";
import { deviceNotInRegistry, fail, ok } from "../result.js";
import { candidateSchema, defineInput, makeField, modelField, typeCodeField } from "../schemas.js";
import type { CandidateInput } from "../schemas.js";
import { SAFETY_CRITICAL_NOTE } from "./list-parts.js";

const input = defineInput({
  make: makeField,
  model: modelField,
  type_code: typeCodeField,
  candidate: candidateSchema,
});

function partList(parts: Part[]): string {
  return parts.map((p) => `${p.partNumber} (${p.description})`).join(", ");
}

/** Copies only the claims that were given. */
function toCandidate(input: CandidateInput): Candidate {
  const claims: Candidate["claims"] = {};
  if (input.models !== undefined) claims.models = input.models;
  if (input.part_numbers !== undefined) claims.partNumbers = input.part_numbers;
  if (input.rated_volts !== undefined) claims.ratedVolts = input.rated_volts;
  if (input.connector !== undefined) {
    claims.connector =
      input.connector.pins === undefined
        ? { type: input.connector.type }
        : { type: input.connector.type, pins: input.connector.pins };
  }
  if (input.dimensions !== undefined) claims.dimensions = input.dimensions;
  return { claims };
}

export function registerCheckFit(server: McpServer, catalogue: Catalogue): void {
  server.registerTool(
    "check_fit",
    {
      title: "Check whether a part fits",
      description:
        "Checks a candidate part against the exact variant of a device by explicit rules, and returns the rules engine's verdict (fits, does_not_fit or unknown) with every check and its manual citation. Only a verdict of fits means the part is proven to fit. Say which part it replaces in candidate.part.",
      inputSchema: input.advert,
      annotations: { readOnlyHint: true },
    },
    (args) => {
      const parsed = input.parse(args);
      if (!parsed.ok) return fail(parsed.message);
      const { make, model, type_code, candidate } = parsed.value;
      const entry = catalogue.find(make, model);
      if (entry === undefined) return deviceNotInRegistry(make, model, catalogue.knownDevices());

      let part: Part | undefined;
      if (entry.parts.length > 0) {
        const wanted = candidate.part?.trim() ?? "";
        if (wanted === "") {
          return fail(
            `Say which part the listing is meant to replace, in candidate.part. The manual lists: ${partList(entry.parts)}.`,
          );
        }
        const matches = Catalogue.matchParts(entry, wanted);
        if (matches.length === 0) {
          return fail(`"${wanted}" is not a part in the manual. The manual lists: ${partList(entry.parts)}.`);
        }
        if (matches.length > 1) {
          return fail(
            `"${wanted}" could mean more than one part. Use the part number. It could be: ${partList(matches)}.`,
          );
        }
        part = matches[0];
      }

      const variant = resolveVariant(entry.device, { printedTypeCode: type_code });
      const verdict = decide({
        device: entry.device,
        variant,
        ...(part !== undefined ? { part } : {}),
        candidate: toCandidate(candidate),
      });

      const notes: string[] = [];
      if (verdict.requiresTechnician) notes.push(SAFETY_CRITICAL_NOTE);
      const data: Record<string, unknown> = {
        status: "checked",
        device: { make: entry.make, model: entry.model },
        verdict,
        notes,
      };
      if (part !== undefined) {
        data["part"] = {
          part_number: part.partNumber,
          description: part.description,
          safety_critical: part.safetyCritical === true,
        };
      }
      if (variant.status === "unknown") {
        const known = entry.device.variants.map((v) => v.typeCode);
        data["known_types"] = known;
        notes.push(
          `Type ${type_code.trim()} is not in the registry for ${entry.make} ${entry.model}. Known types: ${known.length > 0 ? known.join(", ") : "none"}.`,
        );
      }
      return ok(data);
    },
  );
}
