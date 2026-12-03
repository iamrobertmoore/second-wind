// Maps registry shapes to the shapes the rules engine takes. Adds no facts.
import { rulesView } from "@second-wind/registry";
import type {
  Citation as RegistryCitation,
  Device as RegistryDevice,
  Part as RegistryPart,
  RepairCase,
  Variant as RegistryVariant,
} from "@second-wind/registry";
import type { Citation, Device, Part, PlateEvidence, Variant } from "@second-wind/rules";

function citation(c: RegistryCitation): Citation {
  const out: Citation = { manual: c.manual, page: String(c.page ?? ""), url: c.url };
  if (c.quote !== undefined) out.quote = c.quote;
  return out;
}

function variant(v: RegistryVariant): Variant {
  const { supply } = v;
  const ranges = (supply.ranges ?? []).map(([min, max]) => ({ min, max }));
  const first = ranges[0];
  const overall =
    first !== undefined
      ? { min: Math.min(...ranges.map((r) => r.min)), max: Math.max(...ranges.map((r) => r.max)) }
      : { min: supply.vMin ?? Number.NaN, max: supply.vMax ?? Number.NaN };
  const out: Variant = {
    typeCode: v.type,
    supplyVolts: overall,
    markets: [v.destination],
    citation: citation(v.citation as RegistryCitation),
  };
  if (ranges.length > 1) out.supplyRanges = ranges;
  if (supply.hz !== undefined) out.frequencyHz = { min: supply.hz, max: supply.hz };
  return out;
}

export function toRulesPart(p: RegistryPart): Part {
  return {
    partNumber: p.partNumber,
    description: p.description,
    safetyCritical: p.safetyCritical,
    kind: p.kind,
    ...(p.ratingIsMaximum === true ? { ratingIsMaximum: true } : {}),
    citation: citation(p.citation as RegistryCitation),
  };
}

/** UNVERIFIED facts are dropped first, by the registry's own `rulesView`. */
export function toRulesDevice(device: RegistryDevice): { device: Device; parts: Part[] } {
  const view = rulesView(device);
  const out: Device = {
    make: view.make,
    model: view.model,
    variants: view.variants.map(variant),
  };
  const source = view.supplySource;
  if (source?.kind === "supplied_from" && source.units !== undefined) {
    out.suppliedFrom = { units: source.units, citation: citation(source.citation) };
  }
  return { device: out, parts: view.parts.map(toRulesPart) };
}

/**
 * Approval marks and the market each one belongs to. An assumption outside the
 * manual: the card says so. Add a mark here only with a source.
 */
export const APPROVAL_MARKETS: Record<string, string> = { BEAB: "United Kingdom" };

/** Reads the plate readings in a case file into what the rules engine takes. */
export function plateEvidence(c: RepairCase): PlateEvidence {
  const out: PlateEvidence = {};
  const printed = c.plate.printed;
  if (c.plate.type_code_printed && printed["type"] !== undefined) {
    out.printedTypeCode = printed["type"];
  }
  const supply = /(\d+)\s*-\s*(\d+)\s*V/.exec(printed["supply"] ?? "");
  if (supply?.[1] !== undefined && supply[2] !== undefined) {
    out.printedSupplyVolts = { min: Number(supply[1]), max: Number(supply[2]) };
  }
  const text = printed["approval_mark"] ?? "";
  const marks = Object.entries(APPROVAL_MARKETS)
    .filter(([mark]) => text.toUpperCase().includes(mark))
    .map(([mark, market]) => ({ mark, market }));
  if (marks.length > 0) out.approvalMarks = marks;
  return out;
}
