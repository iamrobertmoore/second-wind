// The hero case for the home page: the evidence card's view, plus the plain data
// the live check needs to run the rules engine again in the browser.
import type { Candidate, PlateEvidence } from "@second-wind/rules";
import type { Device as RegistryDevice, RepairCase } from "@second-wind/registry";
import { plateEvidence } from "./adapter";
import { buildCaseView } from "./case-view";
import type { CandidateView, CaseView } from "./case-view";
import { CASE_TARGETS, cases, findDevice } from "./data";

export type LiveCandidate = { id: string; name: string; claimLine: string; candidate: Candidate };

/** Everything here is plain JSON, so a server page can hand it to a client component. */
export type LiveCheckInput = {
  device: RegistryDevice;
  plate: PlateEvidence;
  partNumber: string;
  candidates: LiveCandidate[];
};

/** "Belt A", or "Generic belt C" when the listing calls itself generic. */
export function candidateName(cand: Pick<CandidateView, "id" | "listing">, partDescription: string): string {
  const letter = cand.id.split("-").pop() ?? cand.id;
  const part = partDescription.trim() === "" ? "Part" : partDescription.trim();
  if (/^generic\b/i.test(cand.listing.trim())) return `Generic ${part.toLowerCase()} ${letter}`;
  return `${part.charAt(0).toUpperCase()}${part.slice(1).toLowerCase()} ${letter}`;
}

/** What the listing claims, in one short line. */
export function claimLine(claims: { models: string[]; partNumbers: string[] }): string {
  const bits: string[] = [];
  if (claims.models.length > 0) bits.push(`model ${claims.models.slice(0, 3).join(", ")}${claims.models.length > 3 ? " and more" : ""}`);
  if (claims.partNumbers.length > 0) bits.push(`part ${claims.partNumbers.join(", ")}`);
  return bits.length > 0 ? `Claims ${bits.join("; ")}` : "Claims no model and no part number";
}

export type HeroCase = { case: RepairCase; view: CaseView; live: LiveCheckInput };

export function heroCase(): HeroCase | undefined {
  const c = cases[0];
  if (c === undefined) return undefined;
  const device = findDevice(c.device.make, c.device.model);
  const target = CASE_TARGETS[c.case];
  if (device === undefined || target === undefined) return undefined;
  const view = buildCaseView(c, device, target);
  const live: LiveCheckInput = {
    device,
    plate: plateEvidence(c),
    partNumber: target,
    candidates: c.candidate_parts.map((cp) => {
      const candidate: Candidate = {
        kind: cp.kind,
        claims: { models: cp.claims.models, partNumbers: cp.claims.part_numbers },
      };
      const claims = { models: cp.claims.models, partNumbers: cp.claims.part_numbers };
      return { id: cp.id, name: candidateName(cp, view.partDescription), claimLine: claimLine(claims), candidate };
    }),
  };
  return { case: c, view, live };
}
