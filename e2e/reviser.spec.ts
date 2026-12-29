import { expect, test } from "@playwright/test";
import { chooseFreeTimer } from "./support/focus";
import { newAccount } from "./support/new-account";

// « Réviser » allégé (D-79, D-86): one heading, the durations, « Options » with the sharing state only; the level card
// with its figures; the session tree with its four stages.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("the start screen keeps only what is needed, and the level card gives clear figures", async ({
  page,
}) => {
  await newAccount(page, "rev");
  await page.goto("/focus");
  const start = page.locator("#nouvelle-seance");
  await expect(start.getByRole("heading", { name: "Prêt à faire pousser un arbre ?" })).toBeVisible();
  await expect(start.getByText("Combien de temps ?")).toBeVisible();
  await expect(start).not.toContainText("Nouvelle session de focus");

  await start.getByText("Options", { exact: true }).click();
  for (const gone of [
    "Objectifs de la session",
    "Son d'ambiance",
    "Partager avec mes amis",
    "Avec un ami",
    "en salle",
  ]) {
    await expect(start).not.toContainText(gone);
  }
  await expect(start.getByText("Partage avec tes amis : activé")).toBeVisible();
  await expect(start.getByRole("link", { name: "tes réglages" })).toHaveAttribute("href", "/profil#reglages");

  // The level card is on the Forêt tab with « Ma forêt » (D-122).
  await expect(page.getByRole("region", { name: /Niveau 1/ })).toHaveCount(0);
  await page.goto("/profil/foret");
  const level = page.getByRole("region", { name: /Niveau 1/ });
  await expect(level.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  await expect(level).toContainText("0 XP au total");
  await expect(level).toContainText("Dans ce niveau");
  await expect(level.locator("[data-level-fill]")).toBeAttached();
});

test("the session tree shows its four stages", async ({ page }) => {
  await newAccount(page, "rev2");
  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: "Lancer le chrono libre" }).click();
  const full = page.getByRole("dialog", { name: "Séance en plein écran" });
  const stages = full.getByRole("list", { name: "Croissance de ton arbre" });
  await expect(stages.getByRole("listitem")).toHaveText(["Graine", "Pousse", "Arbuste", "Arbre"]);
  await expect(stages.locator('[aria-current="step"]')).toHaveText("Graine");
  await expect(full.getByText("Pousse dans 10 min")).toBeVisible();
});
