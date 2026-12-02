import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findBannedName } from "./banned-names";
import { repoRoot } from "../lib/spec-steps";

const web = path.join(repoRoot(), "apps", "web");
const css = readFileSync(path.join(web, "app", "globals.css"), "utf8");

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return files(full, ext);
    return ext.test(name) ? [full] : [];
  });
}

const sources = [
  ...files(path.join(web, "app"), /\.(tsx?|css)$/),
  ...files(path.join(web, "components"), /\.tsx?$/),
  ...files(path.join(web, "lib"), /\.ts$/),
  ...files(path.join(web, "public"), /\.svg$/),
].map((file) => ({ file: path.relative(web, file), text: readFileSync(file, "utf8") }));

describe("the booklet world", () => {
  it("has depth only from keylines: no shadows, gradients or glass in the stylesheet", () => {
    expect(css).not.toMatch(/box-shadow|text-shadow|gradient\(|backdrop-filter|filter:\s*drop-shadow/);
  });

  it("uses brick red only in the belt drawing, the belt mark and the INCORRECT mark", () => {
    const users = sources.filter((s) => /#e53935|var\(--brick\)/i.test(s.text)).map((s) => s.file).sort();
    expect(users).toEqual([
      "app/globals.css",
      "components/Marks.tsx",
      "components/PlatterDrawing.tsx",
      "components/StepDrawings.tsx",
    ]);
    expect(css.match(/#e53935|var\(--brick\)/gi)).toEqual(["#e53935"]);
  });

  it("self-hosts Archivo from public/fonts", () => {
    for (const name of ["archivo-latin.woff2", "archivo-latin-ext.woff2"]) {
      expect(existsSync(path.join(web, "public", "fonts", name)), name).toBe(true);
      expect(css).toContain(`url("/fonts/${name}")`);
    }
    expect(sources.some((s) => /fonts\.googleapis|fonts\.gstatic/.test(s.text))).toBe(false);
  });

  it("keeps display numerals at or below 6rem and letter spacing at or above -0.04em", () => {
    const sizes = [...css.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1] ?? "");
    for (const size of sizes) {
      for (const rem of size.matchAll(/(\d+(?:\.\d+)?)rem/g)) expect(Number(rem[1]), size).toBeLessThanOrEqual(6);
    }
    for (const m of css.matchAll(/letter-spacing:\s*(-?\d*\.?\d+)em/g)) {
      expect(Number(m[1])).toBeGreaterThanOrEqual(-0.04);
    }
  });

  it("uses only the type ramp documented in DESIGN.md", () => {
    const design = readFileSync(path.join(web, "DESIGN.md"), "utf8");
    const front = design.split("---")[1] ?? "";
    const ramp = new Set(
      [...front.matchAll(/fontSize:\s*"([^"]+)"/g)].flatMap((m) =>
        [...(m[1] ?? "").matchAll(/(\d+(?:\.\d+)?)rem/g)].map((r) => Number(r[1])),
      ),
    );
    expect(ramp.has(0.875), "caption step").toBe(true);
    for (const m of css.matchAll(/font-size:\s*([^;]+);/g)) {
      const value = m[1] ?? "";
      if (/\dem\b/.test(value) && !/rem/.test(value)) continue;
      for (const rem of value.matchAll(/(\d+(?:\.\d+)?)rem/g)) {
        expect(ramp.has(Number(rem[1])), `${value} is not on the ramp`).toBe(true);
      }
    }
  });

  it("documents the caption step in the frontmatter, the Typography section and design.json", () => {
    const design = readFileSync(path.join(web, "DESIGN.md"), "utf8");
    expect(design).toMatch(/^ {2}caption:\n(?: {4}.*\n)*? {4}fontSize: "0\.875rem"/m);
    expect(design).toMatch(/- \*\*Caption\*\* \(400, 0\.875rem/);
    const json = JSON.parse(readFileSync(path.join(web, ".impeccable", "design.json"), "utf8")) as {
      extensions: { typographyMeta: Record<string, unknown> };
    };
    expect(Object.keys(json.extensions.typographyMeta)).toContain("caption");
  });

  it("draws a visible 3px accent focus ring", () => {
    expect(css).toMatch(/:focus-visible\s*{\s*outline:\s*3px solid var\(--accent\)/);
  });

  it("has exactly one animation, and only when motion is welcome", () => {
    expect(css.match(/animation:/g)).toHaveLength(1);
    expect(css.match(/transition/g)).toBeNull();
    const at = css.indexOf("animation:");
    expect(css.lastIndexOf("@media (prefers-reduced-motion: no-preference)", at)).toBeGreaterThan(-1);
  });
});

describe("house rules in the web sources", () => {
  it("contain no em dash", () => {
    for (const s of sources) expect(s.text.includes("\u2014"), s.file).toBe(false);
  });

  it("use authored icons, never emoji or symbol glyphs", () => {
    const glyphs = /[\p{Extended_Pictographic}\u2190-\u21FF\u2500-\u27BF\u2B00-\u2BFF]/u;
    for (const s of sources) expect(glyphs.test(s.text), s.file).toBe(false);
  });

  it("name no retailer, marketplace or third-party product brand", () => {
    for (const s of sources) expect(findBannedName(s.text), s.file).toBeUndefined();
  });

  it("have no ghost tabs: no step-ghost class in the markup or the stylesheet", () => {
    for (const s of sources) expect(s.text.includes("step-ghost"), s.file).toBe(false);
  });

  it("keep drawing labels, pins and printed text at 14px or more", () => {
    for (const cls of ["dlabel", "dpin", "dprint", "dkey-n"]) {
      const rule = new RegExp(`\\.${cls}\\s*{[^}]*font-size:\\s*([\\d.]+)rem`).exec(css);
      expect(Number(rule?.[1]) * 16, cls).toBeGreaterThanOrEqual(14);
    }
  });

  it("ship none of the design brief's labels", () => {
    const labels = /\b(THESIS|OWN-WORLD|FIRST VIEWPORT|Direction contract|seed:)/;
    for (const s of sources) expect(labels.test(s.text), s.file).toBe(false);
  });
});
