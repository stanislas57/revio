import { expect, test } from "@playwright/test";

// Public prototype of the agenda week on a phone (invented data, no account, nothing saved).
test.describe("agenda week prototype", () => {
  test("is marked as example data and never scrolls the page sideways", async ({ page }) => {
    await page.goto("/design-system/agenda-semaine");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByText("Données d'exemple").first()).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  test("zoom: the buttons and the slider change the zoom, and the grid then slides sideways", async ({
    page,
  }) => {
    await page.goto("/design-system/agenda-semaine");
    const section = page.locator("section[aria-labelledby=v-A]");
    const value = section.getByTestId("zoom-value");
    await expect(value).toHaveText("0 %");
    await section.getByRole("button", { name: "Zoomer", exact: true }).click();
    await expect(value).toHaveText("25 %");
    await section.getByRole("button", { name: "Dézoomer", exact: true }).click();
    await expect(value).toHaveText("0 %");
    await expect(section.getByRole("button", { name: "Dézoomer", exact: true })).toBeDisabled();
    await section.getByRole("slider", { name: "Niveau de zoom" }).fill("100");
    await expect(value).toHaveText("100 %");
    const grid = section.getByTestId("week-A");
    expect(await grid.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
  });

  test("the 5 / 7 days choice hides the week-end and says so", async ({ page }) => {
    await page.goto("/design-system/agenda-semaine");
    const section = page.locator("section[aria-labelledby=v-B]");
    await section.getByText("Lun–Ven", { exact: true }).click();
    await expect(section.getByRole("list", { name: /samedi/ })).toHaveCount(0);
    await expect(section.getByText("2 événements du week-end sont masqués")).toBeVisible();
    await section.getByText("Semaine entière", { exact: true }).click();
    await expect(section.getByRole("list", { name: /samedi/ })).toHaveCount(1);
  });

  test("at the minimal zoom the whole week fits the screen", async ({ page }) => {
    await page.goto("/design-system/agenda-semaine");
    const grid = page.locator("section[aria-labelledby=v-A]").getByTestId("week-A");
    expect(await grid.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    await expect(page.locator("section[aria-labelledby=v-A]").getByRole("list")).toHaveCount(7);
  });
});
