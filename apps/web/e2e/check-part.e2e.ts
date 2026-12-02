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
  await expect(result.getByText("Verdict:")).toContainText("INCORRECT");
  const box = result.locator("[data-result-box='done']");
  await expect(box.locator(".verdict-line [data-badge]")).toHaveAttribute("data-badge", "does_not_fit");
  await expect(box).toContainText("Belt PEB1060");
  await expect(box.locator("svg").first()).toBeVisible();
  await expect(box.locator("a[data-cite]")).toHaveText("PEB1060, ARP1552 parts list, page 6");
  const identity = result.locator("[data-rule='identity']");
  await expect(identity).toHaveAttribute("data-result", "does_not_fit");
  await expect(identity).toContainText("INCORRECT");
  await expect(identity).toContainText("claims neither part number PEB1060");
  await expect(identity).toContainText("ARP1552, page 6");
});

test("the form has three groups, numbered with the booklet's numerals", async ({ page }) => {
  await page.goto("/check");
  await expect(page.locator(".fit-group .chapter-head .numeral")).toHaveText(["1", "2", "3"]);
  await expect(page.locator(".fit-group h2")).toHaveText(["The device", "What the listing says", "Check it"]);

  const device = page.locator(".fit-group").nth(0);
  for (const name of [/^Make/, /^Model$/, /^Type/, /^Part to replace/]) {
    await expect(device.getByRole("combobox", { name })).toBeVisible();
  }
  const listing = page.locator(".fit-group").nth(1);
  await expect(listing.getByLabel("Part numbers it claims")).toBeVisible();
  await expect(listing.getByLabel("Dimensions")).toBeVisible();
  const last = page.locator(".fit-group").nth(2);
  await expect(last.getByRole("button", { name: "Check the part" })).toBeVisible();
  await expect(last.locator("#result")).toBeVisible();

  const sizes = await page.locator(".fit-group .numeral").evaluateAll((els) =>
    els.map((el) => parseFloat(getComputedStyle(el).fontSize)),
  );
  for (const size of sizes) expect(size).toBeGreaterThanOrEqual(44);
  await expect(page.locator(".check-layout, form.fit fieldset")).toHaveCount(0);
});

test("the check page shows an empty result before any check, as a dashed call-out with a question mark", async ({
  page,
}) => {
  await page.goto("/check");
  await expect(page.locator("#result")).toContainText("No check yet");
  await expect(page.locator("#result [data-verdict]")).toHaveCount(0);
  const box = page.locator("#result [data-result-box='empty']");
  await expect(box).toBeVisible();
  expect(await box.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe("dashed");
  await expect(box.locator("svg")).toHaveCount(1);
  await expect(box.locator("[data-badge]")).toHaveCount(0);
});
