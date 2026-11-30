import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { normaliseKey } from "@second-wind/rules";
import { Catalogue } from "../catalogue.js";
import { deviceNotInRegistry, fail, ok } from "../result.js";
import { defineInput, makeField, modelField, typeCodeField } from "../schemas.js";

const input = defineInput({ make: makeField, model: modelField, type_code: typeCodeField });

export function registerLookupVariant(server: McpServer, catalogue: Catalogue): void {
  server.registerTool(
    "lookup_variant",
    {
      title: "Look up a variant",
      description:
        "Finds one variant (type) of a device in the service manual's variant table, with its supply range, markets and manual page. If the type is not in the registry, lists the types it does know for that model.",
      inputSchema: input.advert,
      annotations: { readOnlyHint: true },
    },
    (args) => {
      const parsed = input.parse(args);
      if (!parsed.ok) return fail(parsed.message);
      const { make, model, type_code } = parsed.value;
      const entry = catalogue.find(make, model);
      if (entry === undefined) return deviceNotInRegistry(make, model, catalogue.knownDevices());
      const device = { make: entry.make, model: entry.model };

      const variant = entry.device.variants.find((v) => normaliseKey(v.typeCode) === normaliseKey(type_code));
      if (variant !== undefined) return ok({ status: "found", device, variant });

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
        type_code: type_code.trim(),
        message: parts.join(" "),
        known_types: known,
      };
      if (unverified.length > 0) data["unverified_types"] = unverified;
      return ok(data);
    },
  );
}
