import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";

// The legal footer inside the app: on every screen, and never hidden under the bottom bar of a phone.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("the app pages end with the legal links, above the bottom bar on a phone", async ({ page }) => {
  // The layout with the bottom bar (the default is the bar at the top).
  await page.addInitScript(() => localStorage.setItem("revio-nav-layout", "sidebar"));
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "legal");

  for (const path of ["/accueil", "/focus", "/profil"]) {
    await page.goto(path);
    await expect(page.locator('[data-nav-layout="sidebar"]')).toBeVisible();
    const links = page.getByRole("navigation", { name: "Informations légales" });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const last = links.getByRole("link", { name: "Mentions légales" });
    await expect(last).toBeInViewport();
    // A trial click fails if the bar covers the link.
    await last.click({ trial: true });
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
