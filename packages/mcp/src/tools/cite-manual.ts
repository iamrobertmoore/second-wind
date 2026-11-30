import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { normaliseKey } from "@second-wind/rules";
import type { Citation as RegistryCitation } from "@second-wind/registry";
import { descriptionHas } from "../catalogue.js";
import type { Catalogue, Entry } from "../catalogue.js";
import { deviceNotInRegistry, fail, ok } from "../result.js";
import { defineInput, makeField, modelField, topicField } from "../schemas.js";

const input = defineInput({ make: makeField, model: modelField, topic: topicField });

type Cited = { about: string; manual: string; page: string; url: string; quote?: string; section?: string };

function cited(about: string, c: RegistryCitation): Cited {
  const out: Cited = { about, manual: c.manual, page: String(c.page), url: c.url };
  if (c.quote !== undefined) out.quote = c.quote;
  if (c.section !== undefined) out.section = c.section;
  return out;
}

type ProcedureAnswer = {
  name: string;
  steps: { number: number; text: string }[];
  citation: Cited;
};

/** Verified procedures whose name has every word of the topic, or all of them for "procedures". */
function proceduresFor(entry: Entry, topic: string): ProcedureAnswer[] {
  const key = topic.trim().toLowerCase();
  const all = key === "procedure" || key === "procedures";
  return (entry.view.procedures ?? [])
    .filter((p) => all || descriptionHas(p.name, key))
    .map((p) => ({
      name: p.name,
      steps: p.steps.map((text, i) => ({ number: i + 1, text })),
      citation: cited(`Where the manual gives the steps for ${p.name}`, p.citation),
    }));
}

function topicsFor(entry: Entry): string[] {
  const topics: string[] = [];
  for (const p of entry.view.procedures ?? []) topics.push(p.name);
  if (entry.view.variants.length > 0) topics.push("variant table");
  if (entry.view.parts.length > 0) topics.push("parts list", ...entry.view.parts.map((p) => p.description.toLowerCase()));
  if (entry.view.supplySource !== undefined) topics.push("supply source");
  return topics;
}

function resolve(entry: Entry, topic: string): Cited[] {
  const key = topic.trim().toLowerCase();
  const { variants, parts, supplySource } = entry.view;
  if (key === "variant table") return variants.map((v) => cited(`Type ${v.type}, ${v.destination}`, v.citation));
  if (key === "parts list") return parts.map((p) => cited(`${p.partNumber}, ${p.description}`, p.citation));
  if (key === "supply source" && supplySource !== undefined) {
    return [cited("Where the device gets its power", supplySource.citation)];
  }
  return parts
    .filter((p) => normaliseKey(p.partNumber) === normaliseKey(topic) || topicNamesPart(topic, p.description))
    .map((p) => cited(`Where the parts list names ${p.description.toLowerCase()} ${p.partNumber}`, p.citation));
}

/** True when any word of the topic is a word of the part's description. */
function topicNamesPart(topic: string, description: string): boolean {
  return topic
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0)
    .some((w) => descriptionHas(description, w));
}

export function registerCiteManual(server: McpServer, catalogue: Catalogue): void {
  server.registerTool(
    "cite_manual",
    {
      title: "Cite the manual",
      description:
        "Gives the manual reference, page and link the registry holds for a topic, such as variant table, parts list, supply source or a part like belt. For a job the manual describes, such as attaching platter belt, it also gives the manual's numbered steps with their page.",
      inputSchema: input.advert,
      annotations: { readOnlyHint: true },
    },
    (args) => {
      const parsed = input.parse(args);
      if (!parsed.ok) return fail(parsed.message);
      const { make, model, topic } = parsed.value;
      const entry = catalogue.find(make, model);
      if (entry === undefined) return deviceNotInRegistry(make, model, catalogue.knownDevices());
      const device = { make: entry.make, model: entry.model };

      const citations = resolve(entry, topic);
      const procedures = proceduresFor(entry, topic);
      if (procedures.length > 0) return ok({ status: "found", device, topic: topic.trim(), citations, procedures });
      if (citations.length > 0) return ok({ status: "found", device, topic: topic.trim(), citations });

      const topics = topicsFor(entry);
      return ok({
        status: "topic_not_in_registry",
        device,
        topic: topic.trim(),
        message: `The registry has no manual page for "${topic.trim()}" for ${entry.make} ${entry.model}. It can cite: ${topics.length > 0 ? topics.join(", ") : "nothing yet"}.`,
        topics,
      });
    },
  );
}
