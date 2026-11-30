import { expect, test } from "@playwright/test";

// Public prototype of a new home (invented figures, no account, nothing saved).
test("home prototype: example data, three variants, real links, nothing scrolls sideways", async ({
  page,
}) => {
  await page.goto("/design-system/accueil");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByText("Données d'exemple").first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(3);
  // The cards and « Démarrer » are real links, not buttons that do nothing.
  for (const href of ["/focus", "/notes/simulateur", "/notes"]) {
    expect(await page.locator(`a[href="${href}"]`).count()).toBeGreaterThanOrEqual(3);
  }
  expect(await page.getByRole("button").count()).toBe(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});
