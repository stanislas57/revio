import { expect, test } from "@playwright/test";

// Legal pages: readable without an account, honest about being a draft, linked from the public screens.
const PAGES = [
  { path: "/confidentialite", title: "Politique de confidentialité" },
  { path: "/conditions", title: "Conditions d'utilisation" },
  { path: "/mentions-legales", title: "Mentions légales" },
];

for (const { path, title } of PAGES) {
  test(`${path} is public, marked as a draft and fits the screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByRole("note")).toContainText("Brouillon");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test("every public page ends with the legal links, and a click opens the page", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Informations légales" })
    .getByRole("link", { name: "Mentions légales" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Mentions légales" })).toBeVisible();

  for (const from of ["/", "/connexion", "/calculateur/note-a-viser", "/confidentialite", "/introuvable"]) {
    await page.goto(from);
    const links = page.getByRole("navigation", { name: "Informations légales" });
    for (const { path } of PAGES) await expect(links.locator(`a[href="${path}"]`)).toBeVisible();
  }
});
