import { expect, test } from "@playwright/test";

test.describe("the Kiro guide", () => {
  test("step 1 links the repository", async ({ page }) => {
    await page.goto("/kiro");
    const step = page.locator(".kiro-steps > li").first();
    const link = step.getByRole("link", { name: "Second Wind repository" });
    await expect(link).toHaveAttribute("href", "https://github.com/iamrobertmoore/second-wind");
  });

  test("names .kiro, power and examples/plates in code formatting", async ({ page }) => {
    await page.goto("/kiro");
    const code = page.locator(".kiro-steps code");
    await expect(code).toHaveText([".kiro", "power", "examples/plates"]);
  });

  test("the home page shows the same guide text", async ({ page }) => {
    await page.goto("/");
    const guide = page.locator(".mini-steps");
    await expect(guide.getByRole("link", { name: "Second Wind repository" })).toHaveAttribute(
      "href",
      "https://github.com/iamrobertmoore/second-wind",
    );
    await expect(guide.locator("code")).toHaveText([".kiro", "power", "examples/plates"]);
  });
});
