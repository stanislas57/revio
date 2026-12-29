import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";

// « Ma forêt » (on the Forêt tab, D-122) follows the time of the device (D-80): dawn, day, dusk, night. Read-only decoration.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");
test.use({ timezoneId: "Europe/Paris" });

async function sceneAt(page: Page, isoWithOffset: string) {
  await page.clock.setFixedTime(new Date(isoWithOffset));
  await page.goto("/profil/foret");
  return page.locator(".fs-root").first();
}

test("the sky follows the device time, in light mode as in dark mode", async ({ page }) => {
  await newAccount(page, "sky");

  const noon = await sceneAt(page, "2026-12-04T13:00:00+01:00");
  await expect(noon).toHaveAttribute("data-sky", "day");
  await expect(noon.locator(".fs-fireflies")).toBeHidden();

  const dusk = await sceneAt(page, "2026-12-04T19:30:00+01:00");
  await expect(dusk).toHaveAttribute("data-sky", "dusk");

  // Night at 23:00 even in light mode: stars, moon and fireflies.
  await page.emulateMedia({ colorScheme: "light" });
  const night = await sceneAt(page, "2026-12-04T23:00:00+01:00");
  await expect(night).toHaveAttribute("data-sky", "night");
  await expect(night.locator(".fs-fireflies")).toBeVisible();
  await expect(night.locator(".fs-moon-shade")).toBeVisible();

  const dawn = await sceneAt(page, "2026-12-05T07:00:00+01:00");
  await expect(dawn).toHaveAttribute("data-sky", "dawn");
  await expect(dawn.locator(".fs-fireflies")).toBeHidden();
});
