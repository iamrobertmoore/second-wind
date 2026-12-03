// The hero case for the home page: the evidence card's view, plus the plain data
// the live check needs to run the rules engine again in the browser.
import type { Candidate, Citation, PlateEvidence, Result, Verdict } from "@second-wind/rules";
import type { Device as RegistryDevice, RepairCase } from "@second-wind/registry";
import { plateEvidence } from "./adapter";
import { buildCaseView } from "./case-view";
import type { CandidateView, CaseView } from "./case-view";
import { CASE_TARGETS, cases, findDevice } from "./data";
import type { OwnerContext } from "./owner-text";

export type LiveCandidate = { id: string; name: string; claimLine: string; shortClaim: string; candidate: Candidate };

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

/** The claim in the fewest words, for a phone: "Listed for PL-225", "Part PEB1060", "No model or part number".
 * A part number is the stronger claim, so it wins when a listing gives both. */
export function shortClaim(claims: { models: string[]; partNumbers: string[] }): string {
  if (claims.partNumbers.length > 0) return `Part ${claims.partNumbers.join(", ")}`;
  const [model, ...rest] = claims.models;
  if (model === undefined) return "No model or part number";
  return `Listed for ${model}${rest.length > 0 ? ` +${rest.length}` : ""}`;
}

/** The claim in a short line for the parts panel: the first model, a count of the rest, the part numbers. */
export function inventoryClaim(claims: { models: string[]; partNumbers: string[] }): string {
  const bits: string[] = [];
  const [first, ...rest] = claims.models;
  if (first !== undefined) bits.push(`Model ${first}${rest.length > 0 ? ` and ${rest.length} more` : ""}`);
  if (claims.partNumbers.length > 0) bits.push(`part ${claims.partNumbers.join(", ")}`);
  return bits.length > 0 ? bits.join("; ") : "No model, no part number";
}

/** The citation the identity rule gave a verdict: the manual's parts list entry. */
export function identityCitation(verdict: Verdict): Citation | undefined {
  const identity = verdict.checks.find((c) => c.rule === "identity" && c.citations.length > 0);
  return identity?.citations[0] ?? verdict.checks.find((c) => c.citations.length > 0)?.citations[0];
}

/** "PEB1060, ARP1552 parts list, page 6". */
export function citationLabel(c: Pick<Citation, "manual" | "page">, partNumber: string): string {
  return `${partNumber}, ${c.manual} parts list, page ${c.page}`;
}

export type NewPartView = { name: string; number: string; result: Result; citation: Citation };

/** The new part in the repair: only a part that passed the fit rules, with the page that says so. */
export function newPartView(view: CaseView): NewPartView | undefined {
  const cand = view.candidates.find((c) => c.canOrder);
  if (cand === undefined) return undefined;
  const citation = identityCitation(cand.verdict);
  if (citation === undefined) return undefined;
  return {
    name: view.partDescription.toLowerCase(),
    number: view.partNumber,
    result: cand.verdict.verdict,
    citation,
  };
}

/** What `ownerText` needs to speak about this case in the owner's words. */
export function ownerContext(view: CaseView): OwnerContext {
  const names: Record<string, string> = {};
  for (const cand of view.candidates) names[cand.id] = candidateName(cand, view.partDescription);
  return { part: view.partDescription.toLowerCase(), model: view.device.model, names };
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
      return {
        id: cp.id,
        name: candidateName(cp, view.partDescription),
        claimLine: claimLine(claims),
        shortClaim: shortClaim(claims),
        candidate,
      };
    }),
  };
  return { case: c, view, live };
}
