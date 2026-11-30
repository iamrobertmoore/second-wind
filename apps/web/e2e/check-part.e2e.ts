import { expect, test } from "@playwright/test";

test("a generic belt is rejected by the rules engine running in the browser", async ({ page }) => {
  await page.goto("/check");
  await expect(page.locator("form.fit[data-ready='yes']")).toBeVisible();

  await page.getByRole("combobox", { name: /^Make/ }).selectOption("Pioneer");
  await page.getByRole("combobox", { name: /^Model$/ }).selectOption("PL-225");
  await page.getByRole("combobox", { name: /^Type/ }).selectOption("WB");
  await page.getByRole("combobox", { name: /^Part to replace/ }).selectOption("PEB1060");
  // A generic belt: no part number, no model.
  await page.getByLabel("Rated from (volts)").fill("220");
  await page.getByLabel("Rated up to (volts)").fill("240");
  await page.getByRole("button", { name: "Check the part" }).click();

  const result = page.locator("#result");
  await expect(result.getByText("Verdict:")).toContainText("Does not fit");
  const identity = result.locator("[data-rule='identity']");
  await expect(identity).toHaveAttribute("data-result", "does_not_fit");
  await expect(identity).toContainText("claims neither part number PEB1060");
  await expect(identity).toContainText("ARP1552, page 6");
});
