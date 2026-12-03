/*
 * Test fixtures. Every value is copied from these registry files, not imported,
 * so packages/rules stays independent of packages/registry:
 *   packages/registry/devices/pioneer-pl-225.json  (variant table ARP1722 page 2, belt PEB1060 at ARP1552)
 *   packages/registry/devices/sony-ps-lx45p.json   (supplied from the HST-D3 or HST-D4)
 *   packages/registry/cases/case-pioneer-pl-225-unit-1.json  (the real plate and its two elimination steps)
 * Where the registry has no value, the fixture leaves the field out.
 */
import type {
  Candidate,
  Check,
  Citation,
  Device,
  Part,
  RuleName,
  Result,
  Variant,
} from "../src/types.js";

const PL225_UPLOAD = "https://www.manualslib.com/manual/3964171/Pioneer-Pl-225.html";

function variantCitation(quote: string): Citation {
  return { manual: "ARP1722", page: "2", url: `${PL225_UPLOAD}?page=2`, quote };
}

/** ARP1722 page 2, the variant table. Used where a test needs any real citation. */
export const variantTableCitation: Citation = variantCitation("WB ... AC220V-240V ... United kingdom");

/** ARP1552 section 3.1 Exterior parts list, item 6, on ManualsLib page 6. */
export const beltCitation: Citation = {
  manual: "ARP1552",
  page: "6",
  url: `${PL225_UPLOAD}?page=6`,
  quote: "6 PEB1060 Belt",
};

export const WEM: Variant = {
  typeCode: "WEM",
  supplyVolts: { min: 220, max: 240 },
  markets: ["European continent"],
  citation: variantCitation("WEM ... AC220V-240V ... European continent"),
};

export const WB: Variant = {
  typeCode: "WB",
  supplyVolts: { min: 220, max: 240 },
  markets: ["United Kingdom"],
  citation: variantCitation("WB ... AC220V-240V ... United kingdom"),
};

/** General export: two separate ranges, 110 to 127 V and 220 to 240 V. */
export const RD: Variant = {
  typeCode: "RD",
  supplyVolts: { min: 110, max: 240 },
  supplyRanges: [
    { min: 110, max: 127 },
    { min: 220, max: 240 },
  ],
  markets: ["General export"],
  citation: variantCitation("RD ... 110V-127V, 220V-240V ... General export"),
};

export const pl225: Device = {
  make: "Pioneer",
  model: "PL-225",
  variants: [WEM, WB, RD],
};

export const peb1060: Part = {
  partNumber: "PEB1060",
  description: "Belt",
  citation: beltCitation,
  kind: "mechanical",
};

/** ARP1552 section 3.1 Exterior parts list, item 44, on ManualsLib page 6. */
export const pyy1047: Part = {
  partNumber: "PYY1047",
  description: "Motor assembly",
  citation: {
    manual: "ARP1552",
    page: "6",
    url: `${PL225_UPLOAD}?page=6`,
    quote: "44 PYY1047 Motor assembly",
  },
  kind: "electrical",
};

/** Same page, item 45, marked with the warning triangle. */
export const pdg1012: Part = {
  partNumber: "PDG1012",
  description: "AC power cord",
  citation: {
    manual: "ARP1552",
    page: "6",
    url: `${PL225_UPLOAD}?page=6`,
    quote: "45 PDG1012 AC power cord",
  },
  safetyCritical: true,
  kind: "electrical",
  ratingIsMaximum: true,
};

/** The real plate: 220-240V~ and BEAB Approved, no type letters. */
export const realPlate = {
  printedSupplyVolts: { min: 220, max: 240 },
  approvalMarks: [{ mark: "BEAB", market: "United Kingdom" }],
};

export const sonyPsLx45p: Device = {
  make: "Sony",
  model: "PS-LX45P",
  variants: [],
  suppliedFrom: {
    units: ["HST-D3", "HST-D4"],
    citation: {
      manual: "PS-LX45P service manual",
      page: "1",
      url: "https://www.manualslib.com/manual/4351412/Sony-Ps-Lx45p.html",
      quote: "Power requirements Supplied from the HST-D3 or HST-D4",
    },
  },
};

export const beltA: Candidate = {
  claims: { models: ["PL-225"] },
};
export const beltB: Candidate = { claims: { partNumbers: ["PEB1060"] } };
export const beltC: Candidate = {
  claims: { dimensions: [{ name: "length", value: 195 }] },
};

export function check(
  result: Result,
  rule: RuleName = "voltage",
  withCitation = true,
): Check {
  return {
    rule,
    result,
    summary: `${rule} is ${result}`,
    citations: withCitation ? [variantTableCitation] : [],
  };
}
