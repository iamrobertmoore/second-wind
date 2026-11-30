import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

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

  test("shows the repair as numbered step panels, each later step over a ghost of the one before", async ({ page }) => {
    await page.goto("/");
    const steps = page.locator("[data-steps] > li");
    await expect(steps.first()).toContainText("Unplug the device from the mains");
    await expect(steps.first().locator(".step-ghost")).toHaveCount(0);
    await expect(steps.nth(1).locator(".step-ghost")).toHaveCount(1);
    await expect(page.locator("[data-step='5'] .callout")).toContainText("PL-225 operating instructions, page 3");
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
    const callout = await page.locator("[data-step='5'] .callout").boundingBox();
    const body = await page.locator("[data-step='5'] .step-body").boundingBox();
    expect(callout && body && callout.y < body.y).toBe(true);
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
