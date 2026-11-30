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

  test("shows the manual's eight fitting steps with page 3", async ({ page }) => {
    const section = page.locator("[data-fitting]");
    const steps = section.locator("[data-fitting-steps] li");
    await expect(steps).toHaveCount(8);
    await expect(steps.nth(0)).toHaveText("Pull dust cover up and off of rear hinges.");
    await expect(steps.nth(6)).toContainText("flat on the pulley, not twisted");
    await expect(steps.nth(7)).toHaveText("Place platter mat on platter.");
    const link = section.getByRole("link", { name: "PL-225 operating instructions, page 3" });
    await expect(link).toHaveAttribute("href", "https://www.manualslib.com/manual/1861664/Pioneer-Pl-225.html?page=3");
  });

  test("shows the strobe-disc planned check, not music", async ({ page }) => {
    await expect(page.locator("[data-planned-check]")).toContainText(
      "platter turns at 33 1/3 rpm and at 45 rpm; the matching ring of a 50 Hz strobe disc stands still under mains lighting",
    );
    await expect(page.locator("body")).not.toContainText(/record plays/i);
  });

  test("still rejects the generic belt, marked INCORRECT with its rule and page", async ({ page }) => {
    const card = page.locator("article[aria-labelledby='cand-belt-C']");
    await expect(card.locator("[data-verdict]")).toHaveAttribute("data-verdict", "does_not_fit");
    await expect(card.locator(".verdict-line")).toContainText("INCORRECT");
    const identity = card.locator("[data-rule='identity']");
    await expect(identity).toHaveAttribute("data-result", "does_not_fit");
    await expect(identity).toContainText("ARP1552, page 6");
  });

  test("draws each step that is not a pure check and shows the new part with its page", async ({ page }) => {
    await expect(page.locator("[data-steps] svg[role='img']")).toHaveCount(8);
    await expect(page.locator("[data-pure-check='yes'] svg[role='img']")).toHaveCount(0);
    const part = page.locator("[data-step='7'] [data-new-part]");
    await expect(part.locator("[data-badge='fits']")).toBeVisible();
    await expect(part.locator("a.cite")).toHaveText("PEB1060, ARP1552 parts list, page 6");
    await expect(page.locator("[data-step='4'] [data-badge='unknown']")).toContainText("UNKNOWN");
    await expect(page.locator("[data-inventory] a[data-cite]")).toHaveCount(3);
  });

  test("opens with the parts inventory and numbers its sections", async ({ page }) => {
    const items = page.locator("[data-inventory] li");
    await expect(items).toHaveCount(3);
    await expect(items.nth(2)).toHaveAttribute("data-result", "does_not_fit");
    await expect(page.locator(".chapter-head .numeral")).toHaveText(["1", "2", "3", "4", "5", "6", "7"]);
    await expect(page.locator("[data-steps] > li")).toHaveCount(11);
    await expect(page.locator(".step-ghost")).toHaveCount(0);
  });
});
