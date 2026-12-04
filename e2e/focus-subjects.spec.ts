import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";
import { chooseFreeTimer } from "./support/focus";

// « Réviser » (D-71): durations, the principle of the forest, then « Ma forêt ». Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("no subject is asked for: preset durations, the forest explained, then my forest", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "fsq");
  await addSubject(page, "Maths", "4");
  await page.goto("/focus");

  await expect(page.getByRole("group", { name: "Matière" })).toHaveCount(0);
  const durations = page.getByRole("group", { name: "Combien de temps ?" });
  await expect(durations.getByRole("radio")).toHaveCount(5);
  await expect(durations.getByRole("radio", { name: "45 min" })).toBeChecked();
  await expect(page.getByRole("region", { name: "Le principe de la forêt" })).toContainText("dès 45 min");
  const forest = page.getByRole("region", { name: "Ma forêt" });
  await expect(forest).toContainText("0 XP");
  await expect(forest).toContainText("Ta clairière attend son premier arbre");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("a session opened from a subject carries it", async ({ page }) => {
  await newAccount(page, "fsq2");
  await addSubject(page, "Maths", "4");
  await openSubject(page, "Maths");
  const subjectId = page.url().split("/").pop();
  await page.goto(`/focus?matiere=${subjectId}`);
  await expect(page.getByText("Séance pour Maths")).toBeVisible();
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer/ }).click();
  const dialog = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Terminer" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
  await expect(page.getByText("Maths", { exact: true })).toBeVisible();
});
