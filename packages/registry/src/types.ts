/** Where a fact comes from: a manual, a page and a URL. */
export interface Citation {
  manual: string;
  /** Null only when the citation is marked UNVERIFIED. */
  page: number | null;
  url: string;
  section?: string;
  quote?: string;
  status?: string;
}

export interface Manual {
  ref: string;
  title?: string;
  url: string;
  pages: number;
  note?: string;
}

export interface Supply {
  vMin?: number;
  vMax?: number;
  ranges?: [number, number][];
  ac: boolean;
  hz?: number;
}

/** Any fact that needs evidence. */
export interface Fact {
  citation?: Citation;
  status?: string;
}

export interface Variant extends Fact {
  type: string;
  supply: Supply;
  destination: string;
}

/** Electrical parts have a voltage rating. Mechanical parts, such as a belt, have none. */
export type PartKind = "electrical" | "mechanical";

export interface Part extends Fact {
  partNumber: string;
  description: string;
  safetyCritical: boolean;
  kind: PartKind;
  /** True for a part whose voltage rating is the most it can take, such as a mains cord: it fits any supply up to that. */
  ratingIsMaximum?: boolean;
}

export interface SupplySource extends Fact {
  kind: "standalone" | "supplied_from";
  units?: string[];
}

/** Steps the manual gives for a job, such as attaching the platter belt. */
export interface Procedure extends Fact {
  name: string;
  steps: string[];
}

export interface Device {
  make: string;
  model: string;
  family: string;
  manuals: Manual[];
  variants: Variant[];
  parts: Part[];
  supplySource: SupplySource;
  procedures?: Procedure[];
}

/** What the rules engine may see: verified facts only, each with a citation. */
export interface VerifiedVariant extends Variant {
  citation: Citation & { page: number };
}
export interface VerifiedPart extends Part {
  citation: Citation & { page: number };
}
export interface VerifiedSupplySource extends SupplySource {
  citation: Citation & { page: number };
}
export interface VerifiedProcedure extends Procedure {
  citation: Citation & { page: number };
}

export interface RulesDevice {
  make: string;
  model: string;
  family: string;
  manuals: Manual[];
  variants: VerifiedVariant[];
  parts: VerifiedPart[];
  /** Undefined when the file has no verified supply source: the rules treat this as unknown. */
  supplySource?: VerifiedSupplySource;
  /** Verified procedures only. */
  procedures?: VerifiedProcedure[];
}

export interface ManualQuote {
  manual: string;
  url: string;
  page?: number;
  quote: string;
  note?: string;
}

export interface InferenceStep {
  evidence: string;
  eliminates: string[];
  because: string;
}

export interface CandidatePart {
  id: string;
  /** The listing's own label. */
  kind: PartKind;
  /** Set once the owner has acted on the listing. */
  status?: "ordered" | "delivered" | "fitted";
  status_date?: string;
  expected_delivery?: { from: string; to: string };
  listing: string;
  claims: { models: string[]; part_numbers: string[] };
  price_gbp?: number;
  postage?: string;
}

export interface RepairCase {
  case: string;
  device: { make: string; model: string };
  plate: {
    photo: string;
    read_on?: string;
    printed: Record<string, string>;
    type_code_printed: boolean;
  };
  variant_inference: {
    candidates: string[];
    steps: InferenceStep[];
    result: string | null;
    status: "confirmed" | "inferred" | "unknown";
    note?: string;
  };
  observed: Record<string, string | ManualQuote>;
  candidate_parts: CandidatePart[];
  /** How the repair will be checked once it is done. */
  planned_check?: string;
  /** What happened once the repair was done, in the owner's words. */
  outcome?: string;
  /** Tasks in the repair spec that did not apply to this unit, by task number. */
  skipped_steps?: { task: number; reason: string }[];
}
