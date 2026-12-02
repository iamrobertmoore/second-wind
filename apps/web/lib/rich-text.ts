// A tiny reader for the guide's own text: `code` and [text](https://link). Nothing else is markup.

export type RichPart =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "link"; text: string; href: string };

const TOKEN = /`([^`]+)`|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g;

/** Splits guide text into plain text, code names and links. Only https links are read as links. */
export function richParts(text: string): RichPart[] {
  const parts: RichPart[] = [];
  let at = 0;
  for (const m of text.matchAll(TOKEN)) {
    const start = m.index ?? 0;
    if (start > at) parts.push({ kind: "text", text: text.slice(at, start) });
    if (m[1] !== undefined) parts.push({ kind: "code", text: m[1] });
    else if (m[2] !== undefined && m[3] !== undefined) parts.push({ kind: "link", text: m[2], href: m[3] });
    at = start + m[0].length;
  }
  if (at < text.length) parts.push({ kind: "text", text: text.slice(at) });
  return parts;
}

/** The same text with the markup removed, for tests and plain contexts. */
export function plainText(text: string): string {
  return richParts(text)
    .map((p) => p.text)
    .join("");
}
