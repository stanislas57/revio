import { expect, test } from "@playwright/test";

// Legal pages: readable without an account, complete and indexable, linked from the public screens.
const PAGES = [
  { path: "/confidentialite", title: "Politique de confidentialité" },
  { path: "/conditions", title: "Conditions d'utilisation" },
  { path: "/mentions-legales", title: "Mentions légales" },
];

for (const { path, title } of PAGES) {
  test(`${path} is public, complete and fits the screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText("À compléter")).toHaveCount(0);
    await expect(page.getByText("Brouillon.")).toHaveCount(0);
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test("the landing page and the login page link to the legal pages", async ({ page }) => {
  for (const from of ["/", "/connexion"]) {
    await page.goto(from);
    const links = page.getByRole("navigation", { name: "Informations légales" });
    for (const { path } of PAGES) await expect(links.locator(`a[href="${path}"]`)).toBeVisible();
  }
});
