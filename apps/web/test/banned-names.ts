// Retailers, marketplaces and third-party product brands the site must never name.
// The device's own make (Pioneer) is the subject of the repair and is allowed.
export const BANNED_NAMES = [
  "Richer Sounds",
  "Audio-Technica",
  "AT-LP60X",
  "eBay",
  "Amazon",
  "Argos",
  "Currys",
  "Gumtree",
  "Etsy",
  "Discogs",
  "Vinted",
  "Facebook Marketplace",
] as const;

/** The first banned name found in `text`, ignoring case, or undefined. */
export function findBannedName(text: string): string | undefined {
  const lower = text.toLowerCase();
  return BANNED_NAMES.find((name) => lower.includes(name.toLowerCase()));
}
