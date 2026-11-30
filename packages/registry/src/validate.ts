// Pure validation: no file system, so this also runs in the browser.
import { Ajv2020, type ErrorObject } from "ajv/dist/2020.js";
import deviceSchema from "../schema/device.schema.json" with { type: "json" };
import caseSchema from "../schema/case.schema.json" with { type: "json" };
import type {
  Device,
  Fact,
  RepairCase,
  RulesDevice,
  VerifiedPart,
  VerifiedProcedure,
  VerifiedSupplySource,
  VerifiedVariant,
} from "./types.js";

const ajv = new Ajv2020({ allErrors: true });
const deviceValidator = ajv.compile<Device>(deviceSchema);
const caseValidator = ajv.compile<RepairCase>(caseSchema);

export class RegistryError extends Error {
  constructor(source: string, errors: ErrorObject[] | null | undefined) {
    const detail = (errors ?? [])
      .map((e) => `${e.instancePath || "/"} ${e.message ?? "is invalid"}`)
      .join("; ");
    super(`${source} is invalid: ${detail}`);
    this.name = "RegistryError";
  }
}

/** Throws a RegistryError naming the source and each failing path. */
export function validateDevice(data: unknown, source = "device"): Device {
  if (!deviceValidator(data)) throw new RegistryError(source, deviceValidator.errors);
  return data;
}

export function validateCase(data: unknown, source = "case"): RepairCase {
  if (!caseValidator(data)) throw new RegistryError(source, caseValidator.errors);
  return data;
}

const UNVERIFIED = /^UNVERIFIED/;

/** True when the fact or its citation is marked UNVERIFIED, or it has no usable citation. */
export function isUnverified(fact: Fact): boolean {
  if (fact.status !== undefined && UNVERIFIED.test(fact.status)) return true;
  if (fact.citation === undefined) return true;
  if (fact.citation.status !== undefined && UNVERIFIED.test(fact.citation.status)) return true;
  return fact.citation.page === null;
}

/** The device as the rules engine sees it: every UNVERIFIED fact removed. */
export function rulesView(device: Device): RulesDevice {
  const variants = device.variants.filter((v) => !isUnverified(v)) as VerifiedVariant[];
  const parts = device.parts.filter((p) => !isUnverified(p)) as VerifiedPart[];
  const view: RulesDevice = {
    make: device.make,
    model: device.model,
    family: device.family,
    manuals: device.manuals,
    variants,
    parts,
  };
  if (!isUnverified(device.supplySource)) {
    view.supplySource = device.supplySource as VerifiedSupplySource;
  }
  view.procedures = (device.procedures ?? []).filter((p) => !isUnverified(p)) as VerifiedProcedure[];
  return view;
}
