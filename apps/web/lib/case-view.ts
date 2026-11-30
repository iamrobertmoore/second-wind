import { decide, resolveVariant } from "@second-wind/rules";
import type { Verdict, VariantResolution } from "@second-wind/rules";
import type { Device as RegistryDevice, RepairCase } from "@second-wind/registry";
import { plateEvidence, toRulesDevice } from "./adapter";

export type CandidateView = {
  id: string;
  listing: string;
  priceGbp?: number;
  postage?: string;
  claims: { models: string[]; partNumbers: string[] };
  verdict: Verdict;
  /** Only `fits` on a part that is not safety-critical. Never anything else. */
  canOrder: boolean;
};

export type CaseView = {
  id: string;
  device: { make: string; model: string };
  variant: VariantResolution;
  /** True when the case file's own inference names the same type as the engine. */
  variantAgreesWithCase: boolean;
  partNumber: string;
  partDescription: string;
  candidates: CandidateView[];
  /** The case file's outcome field, if it ever has one. */
  outcome?: string;
};

export function buildCaseView(
  c: RepairCase,
  registryDevice: RegistryDevice,
  partNumber: string,
): CaseView {
  const { device, parts } = toRulesDevice(registryDevice);
  const part = parts.find((p) => p.partNumber === partNumber);
  if (part === undefined) {
    throw new Error(`${c.case}: part ${partNumber} is not a verified part of ${device.model}`);
  }
  const variant = resolveVariant(device, plateEvidence(c));

  const candidates = c.candidate_parts.map((cp): CandidateView => {
    const verdict = decide({
      device,
      variant,
      part,
      candidate: { claims: { models: cp.claims.models, partNumbers: cp.claims.part_numbers } },
    });
    const view: CandidateView = {
      id: cp.id,
      listing: cp.listing,
      claims: { models: cp.claims.models, partNumbers: cp.claims.part_numbers },
      verdict,
      canOrder: verdict.verdict === "fits" && !verdict.requiresTechnician,
    };
    if (cp.price_gbp !== undefined) view.priceGbp = cp.price_gbp;
    if (cp.postage !== undefined) view.postage = cp.postage;
    return view;
  });

  const out: CaseView = {
    id: c.case,
    device: c.device,
    variant,
    variantAgreesWithCase: variant.variant?.typeCode === c.variant_inference.result,
    partNumber,
    partDescription: part.description,
    candidates,
  };
  const outcome = (c as unknown as { outcome?: unknown }).outcome;
  if (typeof outcome === "string") out.outcome = outcome;
  return out;
}
