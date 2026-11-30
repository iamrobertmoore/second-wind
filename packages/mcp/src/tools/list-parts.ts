import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { descriptionHas } from "../catalogue.js";
import type { Catalogue } from "../catalogue.js";
import { deviceNotInRegistry, fail, ok } from "../result.js";
import { defineInput, makeField, modelField } from "../schemas.js";

const input = defineInput({
  make: makeField,
  model: modelField,
  description: z
    .string({ error: "Give the part as a word or two, for example belt." })
    .optional()
    .describe("Optional. Only parts whose description has every one of these words, for example belt."),
});

export const SAFETY_CRITICAL_NOTE =
  "Safety-critical part. Replace it only with this exact part, and only by a qualified technician. This repair needs a qualified technician.";

export function registerListParts(server: McpServer, catalogue: Catalogue): void {
  server.registerTool(
    "list_parts",
    {
      title: "List parts from the manual",
      description:
        "Lists the parts in the service manual's parts list for a device, each with its manual page and a flag for safety-critical parts. Optionally filters by a word from the description, such as belt.",
      inputSchema: input.advert,
      annotations: { readOnlyHint: true },
    },
    (args) => {
      const parsed = input.parse(args);
      if (!parsed.ok) return fail(parsed.message);
      const { make, model, description } = parsed.value;
      const entry = catalogue.find(make, model);
      if (entry === undefined) return deviceNotInRegistry(make, model, catalogue.knownDevices());
      const device = { make: entry.make, model: entry.model };

      if (entry.parts.length === 0) {
        return ok({
          status: "ok",
          device,
          parts: [],
          message: `The registry has no parts list for ${entry.make} ${entry.model} yet.`,
        });
      }

      const wanted = description?.trim() ?? "";
      const chosen = wanted === "" ? entry.parts : entry.parts.filter((p) => descriptionHas(p.description, wanted));
      if (chosen.length === 0) {
        return ok({
          status: "no_match",
          device,
          parts: [],
          message: `No part in the manual is described as "${wanted}". These are the parts it lists.`,
          all_parts: entry.parts.map((p) => ({ part_number: p.partNumber, description: p.description })),
        });
      }

      return ok({
        status: "ok",
        device,
        parts: chosen.map((p) => {
          const item: Record<string, unknown> = {
            part_number: p.partNumber,
            description: p.description,
            safety_critical: p.safetyCritical === true,
            citation: p.citation,
          };
          if (p.safetyCritical === true) item["note"] = SAFETY_CRITICAL_NOTE;
          return item;
        }),
      });
    },
  );
}
