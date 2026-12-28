import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { publishSession } from "./support/social";

// D-109: when the summary of a session cannot offer a photo, it says why (before, it showed nothing).
// Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("a session not shared with friends says why there is no photo, and links to the settings", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const username = await newAccount(page, "phw");
  await page.goto("/profil#reglages");
  await page.getByLabel("Partager mes séances par défaut").uncheck();
  await page.getByRole("button", { name: "Enregistrer les réglages" }).click();
  await expect(page.getByText("Réglages enregistrés.")).toBeVisible();

  await publishSession(page, username);
  await expect(page.getByRole("region", { name: "Ajouter une photo à ta séance" })).toHaveCount(0);
  const why = page.getByRole("region", { name: "Photo de la séance" });
  await expect(why).toContainText("n'était pas partagée avec tes amis");
  await why.getByRole("link", { name: "Ouvrir mes réglages" }).click();
  await expect(page).toHaveURL(/\/profil#reglages$/);
});

test("a shared session still offers the photo", async ({ page }) => {
  test.setTimeout(90_000);
  const username = await newAccount(page, "phs");
  await publishSession(page, username);
  await expect(page.getByRole("region", { name: "Ajouter une photo à ta séance" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Photo de la séance" })).toHaveCount(0);
});
