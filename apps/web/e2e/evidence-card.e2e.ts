import { expect, test } from "@playwright/test";

test.describe("the PL-225 evidence card", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/repairs/pioneer-pl-225-unit-1");
  });

  test("shows the motor as running, in the same table as the other observations", async ({ page }) => {
    const motor = page.locator("table[data-observed] tr[data-motor]");
    await expect(motor).toHaveAttribute("data-motor", "running");
    await expect(motor).toContainText("Running");
    await expect(motor).toContainText("The motor pulley turns when the tonearm is moved inward");
    await expect(page.locator("table[data-observed] tr")).toHaveCount(6);
  });

  test("labels what was seen in sentence case and in plain words", async ({ page }) => {
    const table = page.locator("table[data-observed]");
    await expect(table.locator("th")).toHaveText([
      "Symptom",
      "Belt",
      "Manual troubleshooting",
      "How to start it",
      "Motor",
      "Cartridge",
    ]);
    await expect(table).not.toContainText(/IMG_|payoff|UNKNOWN/);
    await expect(table.locator("tr[data-observed-key='cartridge']")).toContainText("It does not matter for the speed check.");
    for (const th of await page.locator("th").all()) {
      const transform = await th.evaluate((el) => getComputedStyle(el).textTransform);
      expect(transform).toBe("none");
    }
  });

  test("shows the real rating plate photo at its own shape", async ({ page }) => {
    const photo = page.locator("#plate-title >> xpath=ancestor::section[1]").locator("img");
    await expect(photo).toHaveAttribute("src", "/photos/pl-225-rating-plate.jpg");
    await expect(photo).toHaveAttribute("alt", /PL-225.*220 to 240 V.*50 and 60 Hz.*2 W.*BEAB Approved.*no type code/);
    await expect(photo).toBeVisible();
    expect(await photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBe(1280);
    const box = await photo.boundingBox();
    expect((box?.width ?? 0) / (box?.height ?? 1)).toBeCloseTo(1280 / 340, 1);
    await expect(page.locator("body")).not.toContainText("placeholder photo");
  });

  test("shows belt A as ordered, with its dates, and no other belt", async ({ page }) => {
    const beltA = page.locator("article[aria-labelledby='cand-belt-A']");
    const order = beltA.locator("[data-order='ordered']");
    await expect(order).toContainText("Ordered on 30 November 2026");
    await expect(order).toContainText("Expected 1 December 2026 to 2 December 2026");
    await expect(page.locator("[data-order]")).toHaveCount(1);
  });

  test("shows belts A and B as fits, with the deciding check and one skipped line", async ({ page }) => {
    for (const id of ["belt-A", "belt-B"]) {
      const card = page.locator(`article[aria-labelledby='cand-${id}']`);
      await expect(card.locator("[data-verdict]")).toHaveAttribute("data-verdict", "fits");
      await expect(card.locator("[data-rule]")).toHaveCount(1);
      await expect(card.locator("[data-rule='identity']")).toHaveAttribute("data-result", "fits");
      await expect(card.locator("[data-rule='identity'] a")).toHaveAttribute("href", /manualslib|pioneer|http/);
      await expect(card.locator("[data-skipped]")).toHaveText(
        "4 checks skipped: the manual gives no rating, connector, size or power source",
      );
    }
  });

  test("has no card inside a card in the candidate belts", async ({ page }) => {
    const cards = page.locator("article[aria-labelledby^='cand-']");
    await expect(cards).toHaveCount(3);
    await expect(page.locator("article .callout .callout, article .callout li, article .panel")).toHaveCount(0);
    for (const card of await cards.all()) {
      await expect(card.locator(".callout")).toHaveCount(1);
      expect(await card.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe("0px");
    }
  });

  test("says the seller's claim is a statement once, in the belt chapter intro", async ({ page }) => {
    const sentence = "A listing's claim is the seller's statement, not a measurement.";
    const text = (await page.locator("main").innerText()).split(sentence).length - 1;
    expect(text).toBe(1);
    await expect(page.locator("#parts-title >> xpath=ancestor::section[1]").locator(".chapter-intro")).toContainText(sentence);
  });

  test("has one list of steps: the manual's eight steps are not repeated before the cards", async ({ page }) => {
    await expect(page.locator("[data-fitting-steps], [data-fitting]")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: /^Fitting the/ })).toHaveCount(0);
    const intro = page.locator("[data-run-source]");
    await expect(intro).toContainText("Keep the device unplugged for every step");
    const link = intro.getByRole("link", { name: "PL-225 operating instructions, page 3" });
    await expect(link).toHaveAttribute("href", "https://www.manualslib.com/manual/1861664/Pioneer-Pl-225.html?page=3");
  });

  test("states the step count the cards show, and not 'done'", async ({ page }) => {
    const cards = await page.locator("[data-steps] > li").count();
    expect(cards).toBe(12);
    const section = page.locator("#steps-title >> xpath=ancestor::section[1]");
    await expect(section.locator(".chapter-intro")).toContainText(`There are ${cards} step cards, one drawing each.`);
    await expect(section.locator(".chapter-intro")).not.toContainText(/done/i);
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

  test("draws every step and shows the new part with its page", async ({ page }) => {
    await expect(page.locator("[data-steps] svg[role='img']")).toHaveCount(12);
    await expect(page.locator("[data-pure-check='yes'] svg[role='img']")).toHaveCount(3);
    const part = page.locator("[data-step='7'] [data-new-part]");
    await expect(part.locator("[data-badge='fits']")).toBeVisible();
    await expect(part.locator("a.cite")).toHaveText("PEB1060, ARP1552 parts list, page 6");
    await expect(page.locator("[data-step='4'] [data-dimensions] [data-badge='unknown']")).toContainText("UNKNOWN");
    await expect(page.locator("[data-inventory] a[data-cite]")).toHaveCount(3);
  });

  test("opens with the parts inventory and numbers its sections", async ({ page }) => {
    const items = page.locator("[data-inventory] li");
    await expect(items).toHaveCount(3);
    await expect(items.nth(2)).toHaveAttribute("data-result", "does_not_fit");
    await expect(page.locator(".chapter-head .numeral")).toHaveText(["1", "2", "3", "4", "5", "6"]);
    await expect(page.locator("[data-steps] > li")).toHaveCount(12);
    await expect(page.locator(".step-ghost")).toHaveCount(0);
  });
});
