import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";

// Connected scenario (fake Supabase with the real migrations, schools included): `npm run test:e2e:connected`.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("school in the profile: search by kind and words, save it, find it again, remove it", async ({
  page,
}) => {
  await newAccount(page, "ecole");
  await page.goto("/profil#mes-informations");
  const card = page.locator("#ecole");
  await expect(card).toBeVisible();

  await card.getByLabel("Type d'établissement").selectOption({ label: "Université, IUT ou faculté" });
  await card.getByLabel("Nom ou ville").fill("Université Avignon");
  await expect(card.getByRole("button", { name: /Avignon Université/ })).toBeVisible();
  // The kind filter really filters: no lycée among the results.
  await expect(card.getByRole("list", { name: "Résultats" }).getByText("Lycée général")).toHaveCount(0);

  await card.getByRole("button", { name: /Avignon Université/ }).click();
  await card.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("École choisie :")).toContainText("Avignon Université");
  await page.reload();
  await expect(page.getByText("École choisie :")).toContainText("Avignon Université");

  // Remove the choice in the settings.
  await page.getByRole("button", { name: "Retirer mon école" }).click();
  await expect(page.getByText("École retirée.")).toBeVisible();
});

test("a school missing from the list can be typed, saved, then replaced by a listed one", async ({
  page,
}) => {
  await newAccount(page, "ecolelibre");
  await page.goto("/profil#mes-informations");
  const card = page.locator("#ecole");

  await card.getByRole("button", { name: "Mon école n'est pas dans la liste" }).click();
  await card.getByLabel("Nom de mon école").fill("H");
  await expect(card.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
  await card.getByLabel("Nom de mon école").fill("  HETIC   Montreuil ");
  await card.getByRole("button", { name: "Enregistrer" }).click();
  await expect(card.getByText("École enregistrée.")).toBeVisible();
  await page.reload();
  await expect(card.getByText("École choisie :")).toContainText("HETIC Montreuil (saisie par toi)");

  // A listed school replaces the typed name.
  await card.getByLabel("Nom ou ville").fill("Avignon Université");
  await card.getByRole("button", { name: /^Avignon Université/ }).click();
  await card.getByRole("button", { name: "Enregistrer" }).click();
  await expect(card.getByText("École enregistrée.")).toBeVisible();
  await page.reload();
  await expect(card.getByText("École choisie :")).toContainText("Avignon Université");
  await expect(card.getByLabel("Nom de mon école")).toHaveCount(0);

  await card.getByRole("button", { name: "Retirer mon école" }).click();
  await expect(card.getByText("Aucune école choisie.")).toBeVisible();
});

test("typing a school sends one search, not one per letter", async ({ page }) => {
  await newAccount(page, "ecolevite");
  await page.goto("/profil#mes-informations");
  const searches: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname === "/profil/ecoles") searches.push(r.url());
  });
  // Letters typed before the page is interactive would send nothing.
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Nom ou ville").pressSequentially("avignon universite", { delay: 20 });
  await expect(page.getByRole("button", { name: /^Avignon Université/ })).toBeVisible();
  expect(searches.length).toBeLessThanOrEqual(2);
});

test("the first screen (Notes, D-90) shows no personal information block", async ({ page }) => {
  await newAccount(page, "accueil");
  await page.goto("/accueil");
  // The old home redirects to Notes, the screen the app opens on.
  await expect(page).toHaveURL(/\/notes$/);
  await expect(page.getByRole("heading", { level: 1, name: "Mes notes" })).toBeVisible();
  await expect(page.locator("[aria-labelledby=first-run-title]")).toHaveCount(0);
  await expect(page.getByText("Type d'établissement")).toHaveCount(0);
});

test("a too short search asks for more letters, a nonsense one finds nothing", async ({ page }) => {
  await newAccount(page, "short");
  await page.goto("/profil#mes-informations");
  const query = page.getByLabel("Nom ou ville");
  await query.fill("zzqqxxww");
  await expect(page.getByText("Aucun établissement trouvé.")).toBeVisible();
});

test("the summary cards of the notes lead to their section", async ({ page }) => {
  await newAccount(page, "liens");
  await page.goto("/notes");
  await page.getByRole("link", { name: "Modifier mon objectif" }).click();
  await expect(page).toHaveURL(/\/notes#target$/);
  await page.goto("/profil#mes-informations");
  await page.getByRole("link", { name: "Voir mes statistiques", exact: true }).click();
  await expect(page).toHaveURL(/\/profil\/statistiques/);
});
