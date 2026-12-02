import { expect, test } from "@playwright/test";

test.describe("numerals on a phone (390 by 844)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const path of ["/repairs/pioneer-pl-225-unit-1", "/check", "/kiro"]) {
    test(`${path}: each numeral is at least 1.6 times the heading beside it`, async ({ page }) => {
      await page.goto(path);
      const pairs = await page.locator(".numeral-md").evaluateAll((els) =>
        els.map((el) => {
          const box = el.closest(".chapter-head, .step-card");
          const heading = box?.querySelector("h2, h3");
          return {
            numeral: parseFloat(getComputedStyle(el).fontSize),
            heading: heading ? parseFloat(getComputedStyle(heading).fontSize) : 0,
          };
        }),
      );
      expect(pairs.length).toBeGreaterThan(0);
      for (const { numeral, heading } of pairs) {
        expect(heading).toBeGreaterThan(0);
        expect(numeral / heading).toBeGreaterThanOrEqual(1.6);
      }
    });
  }
});
