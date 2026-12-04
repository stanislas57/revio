import { expect, test } from "@playwright/test";

// Runs without a Supabase project: checks public pages and that protected
// routes are never reachable anonymously.
test("landing page links to login", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Calcule ta moyenne/ })).toBeVisible();
  await page
    .getByRole("link", { name: /se connecter/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/connexion/);
});

for (const path of [
  "/accueil",
  "/focus",
  "/focus/seance/00000000-0000-0000-0000-000000000000",
  "/social",
  "/profil",
]) {
  test(`anonymous visit to ${path} redirects to login`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/connexion/);
  });
}

test("public demo shows sample screens without Supabase", async ({ page }) => {
  await page.goto("/demo");
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByText("Pas encore disponible")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Social" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Quelle note viser ?" })).toBeVisible();
});

test("the calendar is gone (D-83): /agenda is not a page any more", async ({ page }) => {
  const res = await page.goto("/agenda");
  expect(res?.status()).toBe(404);
});
