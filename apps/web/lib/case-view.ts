import { decide, resolveVariant } from "@second-wind/rules";
import { rulesView } from "@second-wind/registry";
import type { Verdict, VariantResolution } from "@second-wind/rules";
import type { Device as RegistryDevice, RepairCase } from "@second-wind/registry";
import { plateEvidence, toRulesDevice } from "./adapter";

const wordsOf = (text: string): string[] => text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w !== "");

export type OrderView = { status: string; on: string; expected?: { from: string; to: string } };

export type Observation = { key: string; text: string; citation?: { manual: string; url: string; page?: number; quote: string } };

export type CandidateView = {
  id: string;
  listing: string;
  priceGbp?: number;
  postage?: string;
  claims: { models: string[]; partNumbers: string[] };
  verdict: Verdict;
  /** Only `fits` on a part that is not safety-critical. Never anything else. */
  canOrder: boolean;
  /** Set once the owner has ordered, received or fitted this listing. */
  order?: OrderView;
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
  /** What the owner saw, in the case file's own words. */
  observations: Observation[];
  /** `running` only when the case file's motor note starts with "runs". */
  motor: "running" | "unknown";
  /** The case file's outcome field, if it ever has one. */
  outcome?: string;
  /** The manual's steps for this part, when the device file holds them. Each cites its page. */
  fitting: { name: string; steps: string[]; citation: { manual: string; page: number; url: string } }[];
  /** How the repair will be checked, from the case file. */
  plannedCheck?: string;
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-12-01" to "1 December 2026". No Date object, so the text never depends on a time zone. */
export function longDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const month = m?.[2] !== undefined ? MONTHS[Number(m[2]) - 1] : undefined;
  if (!m || month === undefined) return iso;
  return `${Number(m[3])} ${month} ${m[1]}`;
}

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
      candidate: { kind: cp.kind, claims: { models: cp.claims.models, partNumbers: cp.claims.part_numbers } },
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
    if (cp.status !== undefined && cp.status_date !== undefined) {
      view.order = { status: cp.status, on: cp.status_date };
      if (cp.expected_delivery !== undefined) view.order.expected = cp.expected_delivery;
    }
    return view;
  });

  const observations = Object.entries(c.observed).map(([key, value]): Observation =>
    typeof value === "string"
      ? { key, text: value }
      : { key, text: value.manual, citation: value },
  );
  const motorText = c.observed["motor"];

  const out: CaseView = {
    id: c.case,
    device: c.device,
    variant,
    variantAgreesWithCase: variant.variant?.typeCode === c.variant_inference.result,
    partNumber,
    partDescription: part.description,
    candidates,
    observations,
    motor: typeof motorText === "string" && motorText.startsWith("runs") ? "running" : "unknown",
    fitting: (rulesView(registryDevice).procedures ?? [])
      .filter((p) => wordsOf(part.description).every((w) => wordsOf(p.name).includes(w)))
      .map((p) => ({ name: p.name, steps: p.steps, citation: p.citation })),
  };
  if (c.planned_check !== undefined) out.plannedCheck = c.planned_check;
  const outcome = (c as unknown as { outcome?: unknown }).outcome;
  if (typeof outcome === "string") out.outcome = outcome;
  return out;
}
