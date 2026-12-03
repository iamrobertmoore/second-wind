import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { decide } from "@second-wind/rules";
import type { Candidate, Part } from "@second-wind/rules";
import { Catalogue } from "../catalogue.js";
import { resolveFor } from "../plate.js";
import { loadOrCreateKey, sign } from "../signing.js";
import { deviceNotInRegistry, fail, ok } from "../result.js";
import {
  NEED_TYPE_OR_PLATE,
  candidateSchema,
  defineInput,
  makeField,
  modelField,
  plateField,
  typeCodeField,
} from "../schemas.js";
import type { CandidateInput } from "../schemas.js";
import { SAFETY_CRITICAL_NOTE } from "./list-parts.js";

const input = defineInput({
  make: makeField,
  model: modelField,
  type_code: typeCodeField,
  plate: plateField,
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
  return input.kind === undefined ? { claims } : { kind: input.kind, claims };
}

/**
 * The check_fit tool's work, without the server: parse, look up, resolve the variant, decide.
 * The repair gate calls this too, to re-run the rules on the input a saved verdict records.
 */
export function checkFit(catalogue: Catalogue, args: unknown): CallToolResult {
  const parsed = input.parse(args);
  if (!parsed.ok) return fail(parsed.message);
  const { make, model, type_code, plate, candidate } = parsed.value;
  if (type_code === undefined && plate === undefined) return fail(NEED_TYPE_OR_PLATE);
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

  const resolved = resolveFor(entry, type_code, plate);
  const variant = resolved.resolution;
  const verdict = decide({
    device: entry.device,
    variant,
    ...(part !== undefined ? { part } : {}),
    candidate: toCandidate(candidate),
  });

  const notes: string[] = [...resolved.notes];
  if (verdict.requiresTechnician) notes.push(SAFETY_CRITICAL_NOTE);
  const data: Record<string, unknown> = {
    status: "checked",
    device: { make: entry.make, model: entry.model },
    verdict,
    variant_status: variant.status,
    notes,
    // The input, echoed, so a saved verdict can be checked again by re-running the rules on it.
    input: parsed.value,
  };
  if (resolved.plateRead !== undefined) {
    data["plate_read"] = resolved.plateRead;
    data["types_left"] = resolved.typesLeft;
  }
  if (part !== undefined) {
    data["part"] = {
      part_number: part.partNumber,
      description: part.description,
      safety_critical: part.safetyCritical === true,
    };
  }
  if (variant.status === "unknown" && type_code !== undefined) {
    const known = entry.device.variants.map((v) => v.typeCode);
    data["known_types"] = known;
    notes.push(
      `Type ${type_code.trim()} is not in the registry for ${entry.make} ${entry.model}. Known types: ${known.length > 0 ? known.join(", ") : "none"}.`,
    );
  }
  return ok(data);
}

/**
 * Adds the signature to a checked result. Everything else in the result is left as it is.
 * Errors and "device not in the registry" carry no verdict and are returned unsigned.
 */
export function signCheckFit(result: CallToolResult, keyPath?: string): CallToolResult {
  const data = result.structuredContent;
  if (result.isError === true || data === undefined || data["status"] !== "checked") return result;
  const decided = data["verdict"] as { verdict: unknown; checks: unknown };
  let signature;
  try {
    const key = keyPath === undefined ? loadOrCreateKey() : loadOrCreateKey(keyPath);
    signature = sign(key, { input: data["input"], verdict: decided.verdict, checks: decided.checks });
  } catch {
    return fail(
      "check_fit could not read or create its signing key, so it will not give a verdict. Check that SECOND_WIND_KEY_FILE, or the folder ~/.second-wind, can be written, then try again.",
    );
  }
  return ok({ ...data, signature });
}

export function registerCheckFit(server: McpServer, catalogue: Catalogue): void {
  server.registerTool(
    "check_fit",
    {
      title: "Check whether a part fits",
      description:
        "Checks a candidate part against the exact variant of a device by explicit rules, and returns the rules engine's verdict (fits, does_not_fit or unknown) with every check and its manual citation. Only a verdict of fits lets a repair go ahead. Say which part it replaces in candidate.part. Give type_code when the plate prints the type letters. Otherwise give plate (printed supply range, frequency, approval marks with their markets): the rules engine infers the variant by elimination and the answer lists every step. Voltage is checked for electrical parts only: a mechanical part such as a belt has its voltage check skipped.",
      inputSchema: input.advert,
      annotations: { readOnlyHint: true },
    },
    (args) => signCheckFit(checkFit(catalogue, args)),
  );
}
