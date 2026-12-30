import { expect, test } from "@playwright/test";
import { chooseFreeTimer } from "./support/focus";
import { newAccount } from "./support/new-account";

// A free session stopped before 5 min plants nothing and posts nothing (so no photo): Revio says it BEFORE the end,
// instead of a summary with no animation and no photo.
test("a free session under 5 min asks before ending, then says why there is no photo", async ({ page }) => {
  await newAccount(page, "short");
  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: "Lancer le chrono libre" }).click();
  const screen = page.getByRole("dialog", { name: /séance/i });
  await expect(screen.getByText(/Encore [1-5] min pour gagner de l’XP et publier ta séance/)).toBeVisible();

  await screen.getByRole("button", { name: "Terminer", exact: true }).click();
  const question = screen.getByRole("alertdialog");
  await expect(question).toContainText("Moins de 5 min : pas d'XP, pas d'arbre et rien n'est publié.");
  // The safe choice keeps the session going.
  await question.getByRole("button", { name: "Continuer" }).click();
  await expect(page).toHaveURL(/\/focus$/);
  await expect(screen.getByRole("button", { name: "Terminer", exact: true })).toBeVisible();

  await screen.getByRole("button", { name: "Terminer", exact: true }).click();
  await screen.getByRole("button", { name: "Terminer quand même" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
  await expect(page.getByRole("heading", { name: "Séance enregistrée" })).toBeVisible();
  await expect(page.getByText(/au moins 5 minutes pour gagner de l.XP et publier ta séance/)).toBeVisible();
});
