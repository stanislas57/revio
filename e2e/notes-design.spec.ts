import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";

// The Notes screens as designed: the subject form (type, colour, goal, next exam), the simulator, the saved
// scenarios and the time split placed in the agenda. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("a subject added with its type, goal and next exam shows them", async ({ page }) => {
  await newAccount(page, "ndz");
  await page.goto("/notes/importer#ajouter-matiere");
  await page.getByLabel("Nom de la matière").fill("Maths");
  await page.getByRole("button", { name: "Spécialité" }).click();
  await page.getByLabel("Coefficient", { exact: true }).fill("16");
  await page.getByRole("button", { name: "Lilas" }).click();
  await page.getByLabel("Objectif de moyenne (facultatif)").fill("15");
  await page.getByLabel(/^Prochain examen/).fill("2099-01-15");
  await page.getByRole("button", { name: "Enregistrer la matière" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Matière ajoutée" })).toBeVisible();

  const card = await openSubject(page, "Maths");
  await expect(card).toContainText("Coef. 16");
  await expect(card).toContainText("Objectif 15,00");

  // The row shows its type; the exam was created with the subject and is listed.
  await page.goto("/notes/matieres");
  await expect(page.getByRole("link", { name: /^Maths.*spécialité/ })).toBeVisible();
  await page.goto("/notes/examens");
  await expect(page.getByRole("listitem").filter({ hasText: "Examen de Maths" })).toBeVisible();
});

test("simulator: the slider gives the new averages, and the hypothesis can be kept as a scenario", async ({
  page,
}) => {
  await newAccount(page, "nsim");
  await addSubject(page, "Maths", "2");
  const card = await openSubject(page, "Maths");
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill("10");
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText("10/20")).toBeVisible();

  await page.goto("/notes/simulateur");
  await page.getByLabel(/^Ta note au prochain contrôle/).fill("16");
  // (10 × 1 + 16 × 1) / 2 = 13 for the subject and, with a single subject, for the whole.
  const status = page.getByRole("status").filter({ hasText: "aujourd'hui" });
  await expect(status).toContainText("13,0");
  await expect(status).toContainText("aujourd'hui 10,0");
  await expect(status).toContainText("Mention Bien à 1,0 pt");

  await page
    .getByRole("region", { name: "Simulateur" })
    .getByRole("button", { name: "Enregistrer comme scénario" })
    .click();
  const saved = page.getByRole("listitem").filter({ hasText: "Maths : 16/20" });
  await expect(saved).toBeVisible();
  await expect(saved).toContainText("13,0");
});

test("time split: the week is laid out, then placed in the agenda", async ({ page }) => {
  await newAccount(page, "ntps");
  await addSubject(page, "Maths", "4");
  await addSubject(page, "Anglais", "2");
  await page.goto("/notes/temps");

  await expect(page.getByRole("heading", { name: "Répartir mon temps" })).toBeVisible();
  // The goal of the week is the daily goal × 7; the rows can be moved by a quarter of an hour.
  await expect(page.getByRole("region", { name: "Temps de révision prévu" })).toContainText("Objectif");
  const maths = page.getByLabel("Temps pour Maths", { exact: true });
  const before = await maths.textContent();
  await page.getByRole("button", { name: "Plus de temps pour Maths" }).click();
  await expect(maths).not.toHaveText(before ?? "");

  await expect(page.getByRole("heading", { name: "Aperçu de la semaine" })).toBeVisible();
  await page.getByRole("button", { name: "Placer dans mon emploi du temps" }).click();
  await expect(page.getByRole("link", { name: "Voir ma semaine" })).toBeVisible();
  // Pressing again adds nothing (the button is off once placed) and the revisions are in the agenda.
  await expect(page.getByRole("button", { name: "Placer dans mon emploi du temps" })).toBeDisabled();
  await page.getByRole("link", { name: "Voir ma semaine" }).click();
  await expect(page).toHaveURL(/\/agenda\?vue=semaine/);
  // The card writes « Maths » (a revision is a Deep Violet card, labelled « Révision » for screen readers).
  await expect(page.getByRole("link", { name: /Maths.*Révision/ }).first()).toBeVisible();
});
