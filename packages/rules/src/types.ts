/** A closed numeric range, for example 220 to 240 volts. */
export type Range = { min: number; max: number };

/** Where a fact comes from. The quote is optional and short. */
export type Citation = {
  manual: string;
  page: string;
  url: string;
  quote?: string;
};

export type RuleName =
  | "voltage"
  | "identity"
  | "connector"
  | "dimension"
  | "supply_source";

/** The result of one rule. `skipped` means the manual gives the rule nothing to work on. */
export type Result = "fits" | "does_not_fit" | "unknown" | "skipped";

/** The combined answer. There is no `skipped` here. */
export type Outcome = "fits" | "does_not_fit" | "unknown";

/** Electrical parts have a voltage rating. Mechanical parts, such as a rubber belt, have none. */
export type PartKind = "electrical" | "mechanical";

export type Connector = { type: string; pins?: number };

/** A dimension the manual states, with its tolerance. */
export type Dimension = {
  name: string;
  value: number;
  tolerance: number;
  unit: string;
};

/** A dimension a seller states. */
export type MeasuredDimension = { name: string; value: number };

/** One row of the manual's variant table. */
export type Variant = {
  typeCode: string;
  /** The overall supply span. For a dual-range type this runs from the lowest to the highest volt. */
  supplyVolts: Range;
  /** Set when the manual lists more than one separate range, for example 110 to 127 V and 220 to 240 V. */
  supplyRanges?: Range[];
  /** Only when the manual's variant table gives it. */
  frequencyHz?: Range;
  markets: string[];
  approvalMarks?: string[];
  citation: Citation;
};

/** A part the manual lists. */
export type Part = {
  partNumber: string;
  description: string;
  citation: Citation;
  connector?: Connector;
  dimensions?: Dimension[];
  safetyCritical?: boolean;
  /** From the manual's parts list. A missing kind means electrical. */
  kind?: PartKind;
  /** A rating that is a ceiling, such as a mains cord's: the part fits any supply up to its highest rated voltage. */
  ratingIsMaximum?: boolean;
};

export type Device = {
  make: string;
  model: string;
  variants: Variant[];
  /** Models the manual itself names as sharing its parts. */
  sharedModels?: { model: string; citation: Citation }[];
  /** Set when the manual says the device is powered from another unit. */
  suppliedFrom?: { units: string[]; citation: Citation };
};

/** A part offered for sale. Every claim is the seller's statement, not a measurement. */
export type Candidate = {
  /** The seller's label. It only counts when there is no manual part to ask. A missing kind means electrical. */
  kind?: PartKind;
  claims: {
    models?: string[];
    partNumbers?: string[];
    ratedVolts?: Range;
    connector?: Connector;
    dimensions?: MeasuredDimension[];
  };
};

/** What was read from the rating plate photo. */
export type PlateEvidence = {
  printedTypeCode?: string;
  printedSupplyVolts?: Range;
  /** Every separate supply range the plate prints, when it prints more than one (a dual-voltage type). */
  printedSupplyRanges?: Range[];
  /** Each mark is tied to one market, for example BEAB and the United Kingdom. */
  approvalMarks?: { mark: string; market: string }[];
};

export type EliminationStep = {
  kind: "supply_range" | "approval_mark";
  evidence: string;
  removed: string[];
  remaining: string[];
  citation: Citation;
};

export type VariantStatus = "confirmed" | "inferred" | "unknown";

export type VariantResolution = {
  status: VariantStatus;
  variant?: Variant;
  steps: EliminationStep[];
};

export type Check = {
  rule: RuleName;
  result: Result;
  summary: string;
  citations: Citation[];
};

export type FitContext = {
  device: Device;
  variant: VariantResolution;
  part?: Part;
  candidate: Candidate;
};

export type Verdict = {
  verdict: Outcome;
  /** Every check, skipped ones included. */
  checks: Check[];
  variant: VariantResolution;
  /** True when the manual marks the part as safety-critical. */
  requiresTechnician: boolean;
};
