import { isUnverified, rulesView } from "@second-wind/registry";
import type { Citation as RegistryCitation, Device as RegistryDevice, RulesDevice } from "@second-wind/registry";
import { normaliseKey } from "@second-wind/rules";
import type { Citation, Device, Part, Range, Variant } from "@second-wind/rules";

/** One device as the server sees it. */
export type Entry = {
  make: string;
  model: string;
  /** The device file as written, UNVERIFIED facts included. Used only to say what is not confirmed. */
  raw: RegistryDevice;
  /** Verified facts only. This is what the tools offer. */
  view: RulesDevice;
  /** The same verified facts in the rules engine's types. */
  device: Device;
  parts: Part[];
};

export function toCitation(c: RegistryCitation): Citation {
  const out: Citation = { manual: c.manual, page: String(c.page), url: c.url };
  if (c.quote !== undefined) out.quote = c.quote;
  return out;
}

function toVariant(v: RulesDevice["variants"][number]): Variant | undefined {
  const ranges: Range[] = (v.supply.ranges ?? []).map(([min, max]) => ({ min, max }));
  let supplyVolts: Range;
  if (v.supply.vMin !== undefined && v.supply.vMax !== undefined) {
    supplyVolts = { min: v.supply.vMin, max: v.supply.vMax };
  } else if (ranges.length > 0) {
    supplyVolts = {
      min: Math.min(...ranges.map((r) => r.min)),
      max: Math.max(...ranges.map((r) => r.max)),
    };
  } else {
    return undefined;
  }
  const variant: Variant = {
    typeCode: v.type,
    supplyVolts,
    markets: [v.destination],
    citation: toCitation(v.citation),
  };
  if (ranges.length > 1) variant.supplyRanges = ranges;
  if (v.supply.hz !== undefined) variant.frequencyHz = { min: v.supply.hz, max: v.supply.hz };
  return variant;
}

function toRulesDevice(view: RulesDevice): Device {
  const device: Device = {
    make: view.make,
    model: view.model,
    variants: view.variants.map(toVariant).filter((v): v is Variant => v !== undefined),
  };
  const source = view.supplySource;
  if (source?.kind === "supplied_from" && source.units !== undefined) {
    device.suppliedFrom = { units: source.units, citation: toCitation(source.citation) };
  }
  return device;
}

function toParts(view: RulesDevice): Part[] {
  return view.parts.map((p) => ({
    partNumber: p.partNumber,
    description: p.description,
    citation: toCitation(p.citation),
    safetyCritical: p.safetyCritical,
    kind: p.kind,
    ...(p.ratingIsMaximum === true ? { ratingIsMaximum: true } : {}),
  }));
}

/** Lower-case words, so "Belt fitting" and "belt" can be compared. */
export function words(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 0);
}

/** True when every word of `text` is a word of the description. */
export function descriptionHas(description: string, text: string): boolean {
  const wanted = words(text);
  const have = new Set(words(description));
  return wanted.length > 0 && wanted.every((w) => have.has(w));
}

export class Catalogue {
  private readonly entries: Entry[];

  constructor(devices: Iterable<RegistryDevice>) {
    this.entries = [...devices].map((raw) => {
      const view = rulesView(raw);
      return {
        make: raw.make,
        model: raw.model,
        raw,
        view,
        device: toRulesDevice(view),
        parts: toParts(view),
      };
    });
  }

  find(make: string, model: string): Entry | undefined {
    return this.entries.find(
      (e) => normaliseKey(e.make) === normaliseKey(make) && normaliseKey(e.model) === normaliseKey(model),
    );
  }

  knownDevices(): string[] {
    return this.entries.map((e) => `${e.make} ${e.model}`);
  }

  /** Types the registry holds but marks UNVERIFIED. */
  static unverifiedTypes(entry: Entry): string[] {
    return entry.raw.variants.filter((v) => isUnverified(v)).map((v) => v.type);
  }

  /** The parts that match a part number exactly, else the parts whose description has every word. */
  static matchParts(entry: Entry, text: string): Part[] {
    const byNumber = entry.parts.filter((p) => normaliseKey(p.partNumber) === normaliseKey(text));
    if (byNumber.length > 0) return byNumber;
    return entry.parts.filter((p) => descriptionHas(p.description, text));
  }
}
