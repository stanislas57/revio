import { expect, test } from "@playwright/test";
import { parisDatePlus } from "./support/dates";
import { newAccount } from "./support/new-account";

// Connected scenario (fake Supabase server): `npm run test:e2e:connected`.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("home: the landing's title, then organic cards that lead to their pages", async ({ page }) => {
  const username = await newAccount(page, "home");
  await page.goto("/accueil");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /Calcule ta moyenne\.\s*Sache quelle note viser\./,
  );
  await expect(page.getByText(`Accueil · Salut, ${username} !`)).toBeVisible();

  // The cards of the dashboard, each one link (one tab stop) to its page.
  for (const [name, url] of [
    ["Voir tous les niveaux", /\/profil#niveaux$/],
    ["Voir ma série", /\/profil$/],
    ["Voir mes statistiques", /\/profil\/statistiques$/],
    ["Voir mes amis", /\/social$/],
    ["Voir mon agenda", /\/agenda$/],
  ] as const) {
    await page.goto("/accueil");
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(url);
  }

  await page.goto("/accueil");
  await expect(page.getByText("Niveau 1 · Novice")).toBeVisible();
  await expect(page.getByText("Lance ta première séance Focus.")).toBeVisible();
  await expect(page.getByText("Ajoute ton premier ami.")).toBeVisible();
  await expect(page.getByText("Rien de prévu dans les deux semaines.")).toBeVisible();
});

test("home: the next agenda item appears in « Prochains événements »", async ({ page }) => {
  await newAccount(page, "homeagenda");
  // Open the week of that date: on a Sunday, tomorrow is not in the current week.
  await page.goto(`/agenda?date=${parisDatePlus(1)}`);
  await page.getByText("Saisie détaillée").click();
  // The page is opened on tomorrow, so the day is already chosen; 18 h to 19 h is the starting range.
  await page.getByLabel("Nom", { exact: false }).first().fill("Révision de chimie");
  await expect(page.locator("output").first()).toContainText("18 h");
  await expect(page.locator("output").first()).toContainText("19 h");
  await page.getByRole("button", { name: "Ajouter à l'agenda" }).click();
  await expect(page.getByText("Révision de chimie").first()).toBeVisible();

  await page.goto("/accueil");
  const upcoming = page.getByRole("heading", { name: "Prochains événements" }).locator("..");
  await expect(upcoming).toContainText("Révision de chimie");
  await expect(upcoming).toContainText("Demain · 18 h 00 · Révision");
});
