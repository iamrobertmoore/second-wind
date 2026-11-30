import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

type Box = { l: number; t: number; r: number; b: number };
type Finding = { figure: string; problem: string };

/**
 * For every drawing on the page: no two labels (or pins, or printed text) overlap, none is clipped by
 * its frame, no wide label covers a painted part of its drawing, and the numbered key stays inside.
 * Everything runs in the page so that the boxes are the ones the visitor sees.
 */
async function findProblems(page: Page): Promise<{ problems: Finding[]; figures: number; items: number }> {
  return page.evaluate(() => {
    const problems: { figure: string; problem: string }[] = [];
    let items = 0;
    const figs = [...document.querySelectorAll<HTMLElement>(".dfig")];
    const shown = (el: Element): boolean => getComputedStyle(el).display !== "none";
    const box = (el: Element): Box => {
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom };
    };
    const SHAPES = new Set(["path", "polygon", "ellipse", "rect", "circle", "line", "polyline"]);
    for (const fig of figs) {
      const name = fig.getAttribute("data-drawing") ?? "drawing";
      const stage = fig.querySelector<HTMLElement>(".dstage");
      if (!stage) continue;
      fig.scrollIntoView({ block: "center" });
      const frame = box(stage);
      const things = [...fig.querySelectorAll<HTMLElement>(".dlabel, .dpin, .dprint")].filter(shown);
      items += things.length;
      const boxes = things.map((el) => ({ el, b: box(el) }));
      for (const { el, b } of boxes) {
        const what = `${el.className} "${(el.textContent ?? "").trim().slice(0, 24)}"`;
        if (b.l < frame.l - 0.5 || b.r > frame.r + 0.5 || b.t < frame.t - 0.5 || b.b > frame.b + 0.5) {
          problems.push({ figure: name, problem: `${what} is clipped by its frame` });
        }
        if (el.scrollWidth > el.clientWidth + 1) problems.push({ figure: name, problem: `${what} overflows its own box` });
      }
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i]!.b;
          const c = boxes[j]!.b;
          if (a.l < c.r - 0.5 && c.l < a.r - 0.5 && a.t < c.b - 0.5 && c.t < a.b - 0.5) {
            problems.push({
              figure: name,
              problem: `"${(boxes[i]!.el.textContent ?? "").trim()}" overlaps "${(boxes[j]!.el.textContent ?? "").trim()}"`,
            });
          }
        }
      }
      // A wide label must not sit on a painted part of the drawing. Leaders and the plate face are allowed.
      const hidden = things.map((el) => [el, el.style.visibility] as const);
      for (const [el] of hidden) el.style.visibility = "hidden";
      for (const { el, b } of boxes.filter(({ el }) => el.classList.contains("dlabel"))) {
        let hit: string | undefined;
        const inset = 3;
        const cols = Math.max(2, Math.ceil((b.r - b.l) / 8));
        const rows = Math.max(2, Math.ceil((b.b - b.t) / 8));
        for (let ix = 0; ix <= cols && !hit; ix++) {
          for (let iy = 0; iy <= rows && !hit; iy++) {
            const x = b.l + inset + ((b.r - b.l - 2 * inset) * ix) / cols;
            const y = b.t + inset + ((b.b - b.t - 2 * inset) * iy) / rows;
            for (const under of document.elementsFromPoint(x, y)) {
              if (!stage.contains(under) || !SHAPES.has(under.tagName.toLowerCase())) continue;
              if (under.closest("[data-leader]") || under.hasAttribute("data-ground")) continue;
              hit = under.tagName.toLowerCase();
              break;
            }
          }
        }
        if (hit) problems.push({ figure: name, problem: `label "${(el.textContent ?? "").trim()}" covers a ${hit} of its drawing` });
      }
      for (const [el, v] of hidden) el.style.visibility = v;
      // The key stands in for the labels when they are pins. It stays inside the figure.
      const key = fig.querySelector<HTMLElement>(".dkey");
      if (key && shown(key)) {
        const f = box(fig);
        for (const li of key.querySelectorAll("li")) {
          const b = box(li);
          if (b.r > f.r + 0.5 || b.l < f.l - 0.5) problems.push({ figure: name, problem: "a key line runs outside the drawing" });
        }
      }
    }
    return { problems, figures: figs.length, items };
  });
}

const WIDTHS = [390, 640, 768, 1024, 1440];

for (const path of ["/", "/repairs/pioneer-pl-225-unit-1"]) {
  for (const width of WIDTHS) {
    test(`drawing labels at ${width} wide on ${path}: none overlaps, none covers a part, none is clipped`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
      await page.goto(path);
      const out = await findProblems(page);
      expect(out.figures).toBeGreaterThanOrEqual(path === "/" ? 13 : 12);
      expect(out.items).toBeGreaterThan(20);
      expect(out.problems).toEqual([]);
    });
  }
}

/**
 * A numbered marker must point at something drawn. For every marker in every drawing: it has a leader whose
 * end dot lies on a painted shape of the drawing, or the marker itself lies on a painted shape.
 */
async function findFloatingMarkers(page: Page): Promise<{ markers: number; floating: string[] }> {
  return page.evaluate(() => {
    const SHAPES = new Set(["path", "polygon", "ellipse", "rect", "circle", "line", "polyline"]);
    const floating: string[] = [];
    let markers = 0;
    for (const fig of document.querySelectorAll<HTMLElement>(".dfig")) {
      const name = fig.getAttribute("data-drawing") ?? "drawing";
      const stage = fig.querySelector<HTMLElement>(".dstage");
      if (!stage) continue;
      fig.scrollIntoView({ block: "center" });
      const hidden = [...fig.querySelectorAll<HTMLElement | SVGElement>("[data-leader], .dpin, .dlabel, .dprint")];
      for (const el of hidden) el.style.visibility = "hidden";
      const onShape = (x: number, y: number, allowGround: boolean): boolean => {
        // The end dot is 3.5 units wide, so test the point and a small ring round it.
        const offsets = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]] as const;
        return offsets.some(([dx, dy]) =>
          document
            .elementsFromPoint(x + dx, y + dy)
            .some(
              (e) =>
                stage.contains(e) &&
                SHAPES.has(e.tagName.toLowerCase()) &&
                (allowGround || !e.hasAttribute("data-ground")),
            ),
        );
      };
      const rect = stage.getBoundingClientRect();
      for (const pin of fig.querySelectorAll<HTMLElement>(".dpin")) {
        markers++;
        const n = pin.getAttribute("data-pin") ?? "?";
        const label = (fig.querySelectorAll(".dlabel")[Number(n) - 1]?.textContent ?? "").trim();
        const leader = fig.querySelector(`[data-leader="${n}"] circle`);
        if (leader) {
          const r = leader.getBoundingClientRect();
          if (!onShape(r.left + r.width / 2, r.top + r.height / 2, false)) {
            floating.push(`${name} marker ${n} "${label}": its leader ends in empty space`);
          }
        } else {
          const x = rect.left + (parseFloat(pin.style.left) / 100) * rect.width;
          const y = rect.top + (parseFloat(pin.style.top) / 100) * rect.height;
          if (!onShape(x, y, true)) floating.push(`${name} marker ${n} "${label}": no leader and not on a drawn element`);
        }
      }
      for (const el of hidden) el.style.visibility = "";
    }
    return { markers, floating };
  });
}

for (const path of ["/", "/repairs/pioneer-pl-225-unit-1"]) {
  for (const width of [390, 1440]) {
    test(`every numbered marker points at something drawn at ${width} wide on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      // The new belt on the home drawing drops into place once. Wait for it to land.
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
      const out = await findFloatingMarkers(page);
      expect(out.markers).toBeGreaterThan(20);
      expect(out.floating).toEqual([]);
    });
  }
}

test("step 3 has no numbered markers and shows the verdict and page as its call-out", async ({ page }) => {
  await page.goto("/");
  const part = page.locator("[data-steps] [data-step='3']");
  await expect(part.locator(".dpin")).toHaveCount(0);
  await expect(part.locator(".dcallout")).toContainText("FITS");
  await expect(part.locator(".dcallout a.cite")).toContainText("page");
});

test("step 12 has two numbered markers and carries the drift warning in its text", async ({ page }) => {
  await page.goto("/");
  const strobe = page.locator("[data-steps] [data-step='12']");
  await expect(strobe.locator(".dpin")).toHaveCount(2);
  await expect(strobe.locator(".step-lines")).toContainText("unplug the device and stop");
});

test("the hero drawing keeps every label inside its frame at 390 wide", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const frame = await page.locator(".drawing").boundingBox();
  const stage = await page.locator(".drawing .dstage").boundingBox();
  const pins = await page.locator(".drawing .dpin").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
  expect(pins).toHaveLength(3);
  for (const p of pins) {
    expect(p.left).toBeGreaterThanOrEqual((stage?.x ?? 0) + 4);
    expect(p.right).toBeLessThanOrEqual((stage?.x ?? 0) + (stage?.width ?? 0) - 4);
    expect(p.bottom).toBeLessThanOrEqual((stage?.y ?? 0) + (stage?.height ?? 0) - 4);
    expect(p.bottom).toBeLessThanOrEqual((frame?.y ?? 0) + (frame?.height ?? 0) - 4);
  }
  await expect(page.locator(".drawing .dkey li").nth(2)).toContainText("Platter, turned upside down");
});

test("pins, key lines and labels are 14px or more at 390 and at 1440", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const sizes = await page
      .locator(".dlabel, .dpin, .dprint, .dkey li, .dkey-n")
      .evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    expect(sizes.length).toBeGreaterThan(50);
    for (const size of sizes) expect(size).toBeGreaterThanOrEqual(14);
  }
});
