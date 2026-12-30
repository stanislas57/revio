import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";
import { chooseFreeTimer } from "./support/focus";

// « Réviser » (D-71, D-92): durations, the principle of the forest, then « Ma forêt ». Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("the subject is optional: preset durations, the forest explained, then my forest", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "fsq");
  await addSubject(page, "Maths", "4");
  await page.goto("/focus");

  // The subject can be picked (D-92), « Sans matière » by default when Revio has nothing to suggest: the small
  // square of the subjects (D-118).
  const subject = page.getByRole("radiogroup", { name: "Quelle matière ?" });
  await expect(subject.getByRole("radio", { name: "Sans matière" })).toBeChecked();
  await expect(subject.getByRole("radio")).toHaveCount(2);
  const durations = page.getByRole("group", { name: "Combien de temps ?" });
  await expect(durations.getByRole("radio")).toHaveCount(7);
  await expect(durations.getByRole("radio", { name: "45 min" })).toBeChecked();
  // « Le principe de la forêt » is gone from Réviser (D-104).
  await expect(page.getByRole("region", { name: "Le principe de la forêt" })).toHaveCount(0);
  // « Ma forêt » moved to the Forêt tab (D-122).
  await expect(page.getByRole("region", { name: "Ma forêt" })).toHaveCount(0);
  await page.goto("/profil/foret");
  const forest = page.getByRole("region", { name: "Ma forêt" });
  await expect(forest).toContainText("0 min");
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
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  const dialog = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Terminer" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
  // The summary names the subject next to the time (D-128).
  await expect(page.getByText(/· Maths$/)).toBeVisible();
});
