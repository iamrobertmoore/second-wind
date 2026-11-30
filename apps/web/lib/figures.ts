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
  newItem: "Audio-Technica AT-LP60X",
  newSeller: "Richer Sounds",
  readOn: "25 Nov 2026",
  repairGbp: 35,
  deckGbp: 27.99,
  beltGbp: 6.75,
  savedGbp: 84,
} as const;
