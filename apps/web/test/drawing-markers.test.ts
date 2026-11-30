import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StepDrawing } from "../components/StepDrawings";
import type { DrawingKey } from "../lib/step-groups";

const KINDS: DrawingKey[] = [
  "unplug",
  "variant",
  "part",
  "dimensions",
  "lift",
  "turn",
  "rim",
  "loop",
  "lower",
  "release",
  "plug",
  "strobe",
];

const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;

describe("numbered markers in the step drawings", () => {
  for (const kind of KINDS) {
    it(`${kind}: every numbered marker has a leader, so none floats in empty space`, () => {
      const html = renderToStaticMarkup(createElement(StepDrawing, { kind }));
      const pins = [...html.matchAll(/data-pin="(\d+)"/g)].map((m) => m[1]);
      const leaders = [...html.matchAll(/data-leader="(\d+)"/g)].map((m) => m[1]);
      expect(leaders).toEqual(pins);
      expect(count(html, /class="dkey-n"/g)).toBe(pins.length);
    });
  }

  it("part: the verdict and the page are the call-out, with no numbered marker", () => {
    const html = renderToStaticMarkup(createElement(StepDrawing, { kind: "part" }));
    expect(html).not.toContain("data-pin");
    expect(html).toContain('class="dcallout"');
    expect(html).toContain("UNKNOWN");
  });

  it("strobe: the drift warning is in the step text, not in the drawing", () => {
    const html = renderToStaticMarkup(createElement(StepDrawing, { kind: "strobe" }));
    expect(html).not.toContain("If it drifts");
    expect(count(html, /data-pin=/g)).toBe(2);
  });
});
