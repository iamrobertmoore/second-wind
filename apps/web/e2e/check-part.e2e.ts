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
  // The yellow UNKNOWN mark from the verdict system, not a plain ink glyph.
  expect(await box.locator("svg.mark rect").getAttribute("fill")).toBe("#FFCD00");
  await expect(box.locator("svg.mark")).toHaveAttribute("width", "56");
});

test("every label sits on its own line above its control, with the same gap", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/check");
  await expect(page.locator("form.fit[data-ready='yes']")).toBeVisible();
  const gaps: number[] = [];
  for (const label of await page.locator("form.fit label").all()) {
    const control = label.locator("select, input, textarea").first();
    const text = (await label.innerText()).split("\n")[0] ?? "";
    const geometry = await label.evaluate((el) => {
      const control = el.querySelector("select, input, textarea") as HTMLElement;
      const words = document.createRange();
      words.selectNodeContents(el.firstChild as Node);
      return { textBottom: words.getBoundingClientRect().bottom, controlTop: control.getBoundingClientRect().top };
    });
    expect(geometry.controlTop, `${text}: control starts below its label text`).toBeGreaterThanOrEqual(geometry.textBottom - 1);
    expect(await control.evaluate((el) => getComputedStyle(el).display), text).toBe("block");
    gaps.push(Number.parseFloat(await control.evaluate((el) => getComputedStyle(el).marginTop)));
  }
  expect(gaps.length).toBeGreaterThanOrEqual(9);
  expect(new Set(gaps)).toEqual(new Set([5.6]));
});

test("a filled check shows the FITS call-out, and saves screenshots for review", async ({ page }) => {
  for (const [name, width, height] of [
    ["filled-1440.png", 1440, 900],
    ["filled-390.png", 390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/check");
    await expect(page.locator("form.fit[data-ready='yes']")).toBeVisible();
    await page.getByRole("combobox", { name: /^Make/ }).selectOption("Pioneer");
    await page.getByRole("combobox", { name: /^Model$/ }).selectOption("PL-225");
    // The plate prints no type code. The manual's table, read against the plate (220 to 240 V), leaves WB.
    await page.getByRole("combobox", { name: /^Type/ }).selectOption("WB");
    await page.getByRole("combobox", { name: /^Part to replace/ }).selectOption("PEB1060");
    await page.getByLabel("Models it claims").fill("PL-225");
    await page.getByRole("button", { name: "Check the part" }).click();

    const box = page.locator("#result [data-result-box='done']");
    await expect(box.locator(".verdict-line [data-badge]")).toHaveAttribute("data-badge", "fits");
    await expect(box.locator(".verdict-line")).toContainText("FITS");
    const result = page.locator("#result");
    await expect(result.locator("[data-badge='skipped']")).toHaveCount(0);
    await expect(result.locator("[data-skipped]")).toHaveText(
      "4 checks skipped: the manual gives no rating, connector, size or power source",
    );
    expect((await result.innerText()).split("A listing's claim is the seller's statement").length - 1).toBe(1);
    await box.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `.impeccable/review/check/${name}`,
      fullPage: true,
    });
  }
});

test("works the type out from what the plate prints, and the same motor listing fits WB but not RD", async ({ page }) => {
  await page.goto("/check");
  await expect(page.locator("form.fit[data-ready='yes']")).toBeVisible();

  await page.getByRole("combobox", { name: /^Make/ }).selectOption("Pioneer");
  await page.getByRole("combobox", { name: /^Model$/ }).selectOption("PL-225");
  await page.getByRole("combobox", { name: /^Type/ }).selectOption({ label: "Work it out from my plate" });
  await page.getByRole("combobox", { name: /^Part to replace/ }).selectOption("PYY1047");
  await page.getByLabel("Part numbers it claims").fill("PYY1047");
  await page.getByLabel("Rated from (volts)").fill("220");
  await page.getByLabel("Rated up to (volts)").fill("240");

  const plate = page.locator("[data-plate]");
  await plate.getByLabel(/^Supply voltage/).fill("220-240");
  await plate.getByLabel(/BEAB/).check();
  await expect(plate.locator("[data-plate-outcome='inferred']")).toContainText("Your plate leaves one type: WB");
  await page.getByRole("button", { name: "Check the part" }).click();
  const result = page.locator("#result");
  await expect(result.locator("[data-result-box='done'] .verdict-line [data-badge]")).toHaveAttribute("data-badge", "fits");
  await expect(result.locator("[data-rule='voltage']")).toContainText("inferred from the plate");

  await plate.getByLabel(/BEAB/).uncheck();
  await plate.getByLabel(/^Supply voltage/).fill("110-127, 220-240");
  await expect(plate.locator("[data-plate-outcome='inferred']")).toContainText("Your plate leaves one type: RD");
  await page.getByRole("button", { name: "Check the part" }).click();
  await expect(result.locator("[data-result-box='done'] .verdict-line [data-badge]")).toHaveAttribute(
    "data-badge",
    "does_not_fit",
  );
  await expect(result.locator("[data-rule='voltage']")).toContainText("110 to 127 V or 220 to 240 V");
});
