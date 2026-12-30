import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";

// Inside the app, pages end on their own background like an app (D-138): the legal pages live in Profil.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("the app pages carry no legal footer; the legal pages are listed in the profile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "legal");

  for (const path of ["/notes", "/focus", "/profil"]) {
    await page.goto(path);
    await expect(page.locator("[data-app-shell]")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Informations légales" })).toBeHidden();
  }

  // The same three pages are listed in the settings of the profile.
  await page.goto("/profil#informations-legales");
  const settings = page.locator("#informations-legales");
  for (const name of ["Politique de confidentialité", "Conditions d'utilisation", "Mentions légales"]) {
    await expect(settings.getByRole("link", { name })).toBeVisible();
  }
  await settings.getByRole("link", { name: "Politique de confidentialité" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Politique de confidentialité" })).toBeVisible();
});
