import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Catalogue } from "../catalogue.js";
import { resolveFor } from "../plate.js";
import { deviceNotInRegistry, fail, ok } from "../result.js";
import { NEED_TYPE_OR_PLATE, defineInput, makeField, modelField, plateField, typeCodeField } from "../schemas.js";

const input = defineInput({ make: makeField, model: modelField, type_code: typeCodeField, plate: plateField });

export function registerLookupVariant(server: McpServer, catalogue: Catalogue): void {
  server.registerTool(
    "lookup_variant",
    {
      title: "Look up a variant",
      description:
        "Finds the exact variant (type) of a device in the service manual's variant table. Give type_code when the plate prints the type letters: the answer is confirmed. Otherwise give plate (printed supply range, frequency, approval marks with their markets): the rules engine removes each type the plate rules out and returns every step with its evidence, and the status is inferred when one type is left, else unknown. If a type code is not in the registry, lists the types it does know for that model.",
      inputSchema: input.advert,
      annotations: { readOnlyHint: true },
    },
    (args) => {
      const parsed = input.parse(args);
      if (!parsed.ok) return fail(parsed.message);
      const { make, model, type_code, plate } = parsed.value;
      if (type_code === undefined && plate === undefined) return fail(NEED_TYPE_OR_PLATE);
      const entry = catalogue.find(make, model);
      if (entry === undefined) return deviceNotInRegistry(make, model, catalogue.knownDevices());
      const device = { make: entry.make, model: entry.model };

      if (type_code === undefined) {
        const r = resolveFor(entry, undefined, plate);
        const data: Record<string, unknown> = {
          status: "resolved",
          device,
          variant_status: r.resolution.status,
          steps: r.resolution.steps,
          types_left: r.typesLeft,
          plate_read: r.plateRead,
          notes: r.notes,
        };
        if (r.resolution.variant !== undefined) data["variant"] = r.resolution.variant;
        return ok(data);
      }

      const typed = resolveFor(entry, type_code, plate);
      const variant = typed.resolution.variant;
      if (variant !== undefined) {
        return ok({ status: "found", device, variant_status: "confirmed", variant, steps: [], notes: typed.notes });
      }

      const known = entry.device.variants.map((v) => ({
        type_code: v.typeCode,
        markets: v.markets,
        citation: v.citation,
      }));
      const unverified = Catalogue.unverifiedTypes(entry);
      const list = known.length > 0 ? known.map((k) => k.type_code).join(", ") : "none";
      const parts = [`Type ${type_code.trim()} is not in the registry for ${entry.make} ${entry.model}. Known types: ${list}.`];
      if (unverified.length > 0) {
        parts.push(`Not yet confirmed against the manual page, so not used: ${unverified.join(", ")}.`);
      }
      const data: Record<string, unknown> = {
        status: "type_not_in_registry",
        device,
        variant_status: "unknown",
        type_code: type_code.trim(),
        message: parts.join(" "),
        known_types: known,
      };
      if (unverified.length > 0) data["unverified_types"] = unverified;
      return ok(data);
    },
  );
}
