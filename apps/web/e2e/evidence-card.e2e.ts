import { expect, test } from "@playwright/test";

test.describe("the PL-225 evidence card", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/repairs/pioneer-pl-225-unit-1");
  });

  test("shows the motor as running", async ({ page }) => {
    const motor = page.locator("[data-motor]");
    await expect(motor).toHaveAttribute("data-motor", "running");
    await expect(motor).toContainText("Running");
    await expect(page.locator("[data-observed-key='motor']")).toContainText(
      "the motor pulley turns when the tonearm is moved inward",
    );
  });

  test("shows belt A as ordered, with its dates, and no other belt", async ({ page }) => {
    const beltA = page.locator("article[aria-labelledby='cand-belt-A']");
    const order = beltA.locator("[data-order='ordered']");
    await expect(order).toContainText("Ordered on 30 November 2026");
    await expect(order).toContainText("Expected 1 December 2026 to 2 December 2026");
    await expect(page.locator("[data-order]")).toHaveCount(1);
  });

  test("shows belts A and B as fits, with the voltage check skipped and its reason", async ({ page }) => {
    for (const id of ["belt-A", "belt-B"]) {
      const card = page.locator(`article[aria-labelledby='cand-${id}']`);
      await expect(card.locator("[data-verdict]")).toHaveAttribute("data-verdict", "fits");
      const voltage = card.locator("[data-rule='voltage']");
      await expect(voltage).toHaveAttribute("data-result", "skipped");
      await expect(voltage).toContainText("mechanical part: no electrical rating");
    }
  });

  test("still rejects the generic belt", async ({ page }) => {
    const card = page.locator("article[aria-labelledby='cand-belt-C']");
    await expect(card.locator("[data-verdict]")).toHaveAttribute("data-verdict", "does_not_fit");
  });
});
