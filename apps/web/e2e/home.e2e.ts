import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { findBannedName } from "../test/banned-names";

async function liveCheck(page: Page) {
  await page.goto("/");
  const live = page.locator("[data-live-check]");
  await expect(live.locator("form[data-ready='yes']")).toBeVisible();
  return live;
}

test.describe("the home page", () => {
  test("puts the numeral, the headline, the drawing, the inventory and the check in the first viewport", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Will this part fit your exact model?");
    const inViewport = async (selector: string) => {
      const box = await page.locator(selector).first().boundingBox();
      expect(box, selector).not.toBeNull();
      expect(box?.y ?? 9999, selector).toBeLessThan(900);
    };
    await inViewport(".lead-head .numeral");
    await inViewport(".drawing svg[role='img']");
    await inViewport("[data-inventory]");
    await inViewport("[data-live-check]");
  });

  test("lists the case's belts with their verdicts in the inventory", async ({ page }) => {
    await page.goto("/");
    const items = page.locator("[data-inventory] li");
    await expect(items).toHaveCount(3);
    await expect(items.locator("[data-badge]")).toHaveText([/FITS/, /FITS/, /INCORRECT/]);
    await expect(items.nth(0)).toContainText("Belt A");
    await expect(items.nth(2)).toContainText("Generic belt C");
  });

  test("starts the live check empty, not with a verdict", async ({ page }) => {
    const live = await liveCheck(page);
    await expect(live.locator("[data-live-result='empty']")).toBeVisible();
    await expect(live.locator("[data-verdict]")).toHaveCount(0);
  });

  test("rejects the generic belt live, with the identity rule and its manual page", async ({ page }) => {
    const live = await liveCheck(page);
    await live.getByRole("radio", { name: /Generic belt C/ }).check();
    await expect(live.locator("[data-verdict]")).toHaveAttribute("data-verdict", "does_not_fit");
    await expect(live.locator(".verdict-line")).toContainText("INCORRECT");
    const identity = live.locator("[data-rule='identity']");
    await expect(identity).toHaveAttribute("data-result", "does_not_fit");
    await expect(identity).toContainText("ARP1552, page 6");
  });

  test("accepts a typed claim of the exact model", async ({ page }) => {
    const live = await liveCheck(page);
    await live.getByRole("radio", { name: /Type what your listing claims/ }).check();
    await expect(live.locator("[data-live-result='empty']")).toBeVisible();
    await live.getByLabel("Model or part number it claims").fill("PL-225");
    await expect(live.locator("[data-verdict]")).toHaveAttribute("data-verdict", "fits");
    await expect(live.locator("[data-rule='identity']")).toContainText("claims model PL-225");
  });

  test("says unknown and asks for the plate when the plate has not been read", async ({ page }) => {
    const live = await liveCheck(page);
    await live.getByRole("radio", { name: /^Belt A/ }).check();
    await expect(live.locator("[data-verdict]")).toHaveAttribute("data-verdict", "fits");
    await live.getByRole("radio", { name: /My plate has not been read yet/ }).check();
    await expect(live.locator("[data-verdict]")).toHaveAttribute("data-verdict", "unknown");
    await expect(live.locator(".missing")).toContainText("Photograph the rating plate");
  });

  test("shows the repair as eleven numbered panels with no ghost tabs", async ({ page }) => {
    await page.goto("/");
    const steps = page.locator("[data-steps] > li");
    await expect(steps).toHaveCount(11);
    await expect(steps.first()).toContainText("Unplug the device from the mains");
    await expect(page.locator(".step-ghost")).toHaveCount(0);
    await expect(page.locator("[data-step='1']")).toContainText("Unplug from the mains");
  });

  test("gives every step that is not a pure check one drawing, with a title", async ({ page }) => {
    await page.goto("/");
    const steps = page.locator("[data-steps] > li");
    const total = await steps.count();
    let drawn = 0;
    for (let i = 0; i < total; i++) {
      const step = steps.nth(i);
      const pure = (await step.getAttribute("data-pure-check")) === "yes";
      const drawing = step.locator("svg[role='img']");
      if (pure) {
        await expect(drawing, `step ${i + 1} is a pure check`).toHaveCount(0);
      } else {
        drawn += 1;
        await expect(drawing, `step ${i + 1} has a drawing`).toHaveCount(1);
        await expect(drawing.locator("title")).not.toHaveText("");
      }
    }
    expect(drawn).toBe(8);
    const pureMoves = await page.locator("[data-pure-check='yes']").evaluateAll((els) => els.map((e) => e.getAttribute("data-move")));
    expect(pureMoves).toEqual(["variant", "part", "dimensions"]);
  });

  test("cites the manual page once for the run and gives each manual step its own check", async ({ page }) => {
    await page.goto("/");
    const run = page.locator("[data-run-source]");
    await expect(run).toHaveCount(1);
    await expect(run).toContainText("PL-225 operating instructions, page 3");
    await expect(page.locator("[data-steps]").getByText("Source:")).toHaveCount(0);
    await expect(page.locator("[data-steps]").getByText("the step is done as the manual says")).toHaveCount(0);
    const checks = await page.locator("[data-steps] .step-lines li", { hasText: "Manual step" }).locator(".step-check").allInnerTexts();
    expect(checks).toHaveLength(8);
    expect(new Set(checks).size).toBe(8);
    await expect(page.locator("[data-step='7']")).toContainText("the belt sits in the groove all the way round");
    await expect(page.locator("[data-step='8']")).toContainText("the loop is on your finger");
  });

  test("shows the new part with its FITS mark and page, and step 4 as UNKNOWN with the question mark", async ({ page }) => {
    await page.goto("/");
    const part = page.locator("[data-step='7'] [data-new-part]");
    await expect(part.locator("[data-badge='fits']")).toContainText("FITS");
    await expect(part.locator("a.cite")).toHaveText("PEB1060, ARP1552 parts list, page 6");
    await expect(part.locator("a.cite")).toHaveAttribute("href", /page=6/);
    const dims = page.locator("[data-step='4'] [data-dimensions]");
    await expect(dims.locator("[data-badge='unknown']")).toContainText("UNKNOWN");
    const fill = await dims.locator("[data-badge='unknown'] svg rect").getAttribute("fill");
    expect(fill?.toLowerCase()).toBe("#ffcd00");
    await expect(dims.locator("[data-badge='unknown'] svg path")).toHaveCount(1);
  });

  test("puts the manual citation beside the badge in every inventory row", async ({ page }) => {
    await page.goto("/");
    const rows = page.locator("[data-inventory] li");
    await expect(rows).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const verdict = rows.nth(i).locator(".part-verdict");
      await expect(verdict.locator("[data-badge]")).toHaveCount(1);
      await expect(verdict.locator("a[data-cite]")).toHaveText("PEB1060, ARP1552 parts list, page 6");
    }
  });

  test("states the saving without naming a shop or a product, and links the source file", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("A new entry-level belt-drive turntable was listed at £119 on 25 Nov 2026.")).toBeVisible();
    await expect(page.getByRole("link", { name: "docs/sources.md" })).toHaveAttribute("href", /docs\/sources\.md$/);
  });

  test("marks the current page in the nav on every page that has a nav link", async ({ page }) => {
    for (const [path, name] of [
      ["/", "Home"],
      ["/check", "Check a part"],
      ["/kiro", "Use it in Kiro"],
    ] as const) {
      await page.goto(path);
      const current = page.locator("nav[aria-label='Main'] a[aria-current='page']");
      await expect(current, path).toHaveCount(1);
      await expect(current, path).toHaveText(name, { useInnerText: true });
    }
    await page.goto("/repairs/pioneer-pl-225-unit-1");
    await expect(page.locator("nav[aria-label='Main'] a[aria-current]")).toHaveCount(0);
  });

  test("names no retailer, marketplace or third-party brand on any page", async ({ page }) => {
    for (const path of ["/", "/check", "/kiro", "/repairs/pioneer-pl-225-unit-1"]) {
      await page.goto(path);
      const text = await page.evaluate(() => {
        const titles = [...document.querySelectorAll("svg title, svg desc")].map((e) => e.textContent ?? "");
        const alts = [...document.querySelectorAll("img")].map((e) => e.getAttribute("alt") ?? "");
        return [document.body.innerText, ...titles, ...alts, document.title].join("\n");
      });
      expect(findBannedName(text), path).toBeUndefined();
    }
  });

  test("shows the planned strobe-disc check, the sourced figures and the Kiro path", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-planned-check]")).toContainText("50 Hz strobe disc");
    await expect(page.getByRole("link", { name: "Global E-waste Monitor 2024, ITU and UNITAR" })).toBeVisible();
    await expect(page.getByText("About £84 saved")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Use it in Kiro", level: 2 })).toBeVisible();
    await expect(page.getByText("Repair in progress")).toBeVisible();
  });

  test("draws a 3px accent focus ring", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const s = getComputedStyle(el);
      return `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`;
    });
    expect(outline).toBe("3px solid rgb(20, 123, 209)");
  });
});

test.describe("at 375px wide", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("nothing scrolls sideways and call-outs sit above their step", async ({ page }) => {
    for (const path of ["/", "/repairs/pioneer-pl-225-unit-1", "/check", "/kiro"]) {
      await page.goto(path);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width, path).toBeLessThanOrEqual(375);
    }
    await page.goto("/");
    const callout = await page.locator("[data-step='7'] .step-callout").boundingBox();
    const body = await page.locator("[data-step='7'] .step-lines").boundingBox();
    expect(callout && body && callout.y < body.y).toBe(true);
  });

  test("keeps the citation link in a narrow call-out to at most two lines", async ({ page }) => {
    await page.goto("/");
    const box = await page.locator("[data-step='7'] a.cite").boundingBox();
    expect(box?.height ?? 999).toBeLessThan(60);
  });
});

test.describe("the first viewport on a phone (390 by 844)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("has a one-row header, 14px labels, the check before the inventory and half the lead in view", async ({ page }) => {
    await page.goto("/");
    const wordmark = await page.locator(".wordmark").boundingBox();
    const links = await page.locator("nav[aria-label='Main'] a").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
    const header = await page.locator(".site-header").boundingBox();
    expect(header?.height ?? 999).toBeLessThan(64);
    for (const top of links) expect(Math.abs(top - (wordmark?.y ?? 0))).toBeLessThan(20);

    const sizes = await page.locator(".drawing .dlabel").evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    expect(sizes.length).toBeGreaterThan(0);
    for (const size of sizes) expect(size).toBeGreaterThanOrEqual(14);

    const check = await page.locator("[data-live-check]").boundingBox();
    const inv = await page.locator("[data-inventory]").boundingBox();
    expect(check && inv && check.y < inv.y).toBe(true);
    expect(check?.y ?? 9999).toBeLessThan(844);

    const lead = await page.locator(".first-lead").boundingBox();
    const visible = Math.min(844, (lead?.y ?? 0) + (lead?.height ?? 0)) - Math.max(0, lead?.y ?? 0);
    expect(visible / (lead?.height ?? 1)).toBeGreaterThanOrEqual(0.5);
  });

  test("keeps every step drawing's labels at 14px or more", async ({ page }) => {
    await page.goto("/");
    const sizes = await page.locator("[data-steps] .dlabel").evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    expect(sizes.length).toBeGreaterThan(8);
    for (const size of sizes) expect(size).toBeGreaterThanOrEqual(14);
  });
});

test.describe("the first viewport on a desktop (1440 by 900)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("has the live check's first inputs inside 900px and a balanced left column", async ({ page }) => {
    await page.goto("/");
    const radio = await page.locator("[data-live-check] input[type='radio']").first().boundingBox();
    expect(radio?.y ?? 9999).toBeLessThan(900);
    const lead = await page.locator(".first-lead").boundingBox();
    const check = await page.locator("[data-live-check]").boundingBox();
    const leadEnd = (lead?.y ?? 0) + (lead?.height ?? 0);
    const checkEnd = (check?.y ?? 0) + (check?.height ?? 0);
    expect(Math.abs(leadEnd - checkEnd)).toBeLessThan(150);
    const drawing = await page.locator(".drawing svg").boundingBox();
    const drawingEnd = (drawing?.y ?? 0) + (drawing?.height ?? 0);
    expect(leadEnd - drawingEnd).toBeLessThan(250);
  });

  test("keeps the giant 1 over the question and the parts panel at the top right", async ({ page }) => {
    await page.goto("/");
    const numeral = await page.locator(".lead-head .numeral").boundingBox();
    const inv = await page.locator("[data-inventory]").boundingBox();
    expect(numeral?.x ?? 9999).toBeLessThan(200);
    expect(inv?.x ?? 0).toBeGreaterThan(800);
    expect(inv?.y ?? 9999).toBeLessThan(200);
  });
});

test.describe("motion", () => {
  test("the belt drops once when motion is welcome", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const anim = await page.locator(".belt-drop").evaluate((el) => {
      const s = getComputedStyle(el);
      return `${s.animationName} ${s.animationIterationCount} ${s.animationTimingFunction}`;
    });
    expect(anim).toBe("belt-drop 1 ease-out");
  });

  test("the belt does not move when reduced motion is asked for", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const name = await page.locator(".belt-drop").evaluate((el) => getComputedStyle(el).animationName);
    expect(name).toBe("none");
  });
});
