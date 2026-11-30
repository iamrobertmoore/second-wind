// These values are copied from docs/sources.md. test/figures.test.ts fails if they drift.
export const EWASTE = {
  generatedBillionKg: 62,
  year: 2022,
  collectedPerCent: 22.3,
  source: {
    name: "Global E-waste Monitor 2024, ITU and UNITAR",
    url: "https://www.itu.int/en/ITU-D/Environment/Pages/Publications/The-Global-E-waste-Monitor-2024.aspx",
  },
} as const;

export const SAVING = {
  newPriceGbp: 119,
  readOn: "25 Nov 2026",
  repairGbp: 35,
  deckGbp: 27.99,
  beltGbp: 6.75,
  savedGbp: 84,
} as const;

/** Where the figures are sourced. The page names no shop or product; the document holds the detail. */
export const SOURCES_PATH = "docs/sources.md";
/** Set NEXT_PUBLIC_REPO_URL (for example the repository's blob/main address) to make this an absolute link. */
export const SOURCES_HREF = process.env["NEXT_PUBLIC_REPO_URL"]
  ? `${process.env["NEXT_PUBLIC_REPO_URL"].replace(/\/+$/, "")}/${SOURCES_PATH}`
  : `/${SOURCES_PATH}`;
