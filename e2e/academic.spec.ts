import { expect, test } from "@playwright/test";
import { openSubject, pickExamChoice } from "./support/notes";
import { skipOnboarding } from "./support/new-account";

// Connected scenario: needs the local fake Supabase server (scripts/fake-supabase.mjs)
// and NEXT_PUBLIC_SUPABASE_* set when the app is built. Skipped otherwise (e.g. in CI).
//   node scripts/fake-supabase.mjs --port 54399 &
//   E2E_CONNECTED=1 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54399 \
//   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=local-fake-key npm run test:e2e -- academic
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("academic flow: subject, grade, exam, simulator, delete", async ({ page }) => {
  await page.goto("/connexion");
  await page.getByRole("button", { name: /Inscris-toi/ }).click();
  await page
    .getByLabel("E-mail")
    .fill(`e2e-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`);
  await page.getByLabel("Mot de passe").fill("Test-Orbite-2026!");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  // The username screen replaces the app until a username is chosen.
  await page.getByLabel("Pseudo").fill(`acad_${Math.random().toString(36).slice(2, 10)}`);
  await page.getByRole("button", { name: "Continuer" }).click();
  await skipOnboarding(page);

  // Convention Revio is always stated, on « Mes notes ».
  await page.goto("/notes");
  await expect(page.getByText(/convention Revio/).first()).toBeVisible();

  // Validation is done server side too: a coefficient above 100 is refused (on « Importer · ajouter »).
  await page.goto("/notes/importer#ajouter-matiere");
  await page.getByLabel("Nom de la matière").fill("Maths");
  await page.getByLabel("Coefficient", { exact: true }).fill("500");
  await page.getByRole("button", { name: "Enregistrer la matière" }).click();
  await expect(page.getByText("Coefficient entre 0 et 100.")).toBeVisible();

  await page.getByLabel("Coefficient", { exact: true }).fill("3");
  await page.getByRole("button", { name: "Enregistrer la matière" }).click();
  await expect(page.getByLabel("Nom de la matière")).toHaveValue("");
  // The subject has its own page, where its grades are added.
  const card = await openSubject(page, "Maths");
  await expect(card).toContainText("Coef. 3");

  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill("8,5");
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText("8,5/20")).toBeVisible();
  await expect(card.getByText("8,50", { exact: true })).toBeVisible();

  // Edit the grade.
  await card.getByRole("button", { name: "Modifier la note" }).click();
  await card.getByLabel("Note", { exact: true }).fill("12");
  await card.getByRole("button", { name: "Enregistrer" }).click();
  await expect(card.getByText("12/20")).toBeVisible();

  // Grade above the scale is refused.
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill("25");
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText("La note dépasse le barème.")).toBeVisible();
  await card.getByRole("button", { name: "Annuler" }).click();

  // Overall target and dashboard gap (« Mes notes »).
  await page.goto("/notes");
  // The objective is folded (D-63): open it.
  await page.getByText("Mon objectif de moyenne").click();
  await page.getByLabel("Objectif de moyenne (/20)").fill("14");
  await page
    .locator("form", { has: page.locator("#target") })
    .getByRole("button", { name: "Enregistrer" })
    .click();
  const banner = page.getByRole("region", { name: "Ma moyenne générale" });
  await expect(banner).toContainText("14,0");
  await expect(banner).toContainText("Encore 2,0 pt pour ton objectif 14,0 et la mention Bien");

  // Exam (on « Examens à venir »: Mes notes is the same short page on every screen, D-74).
  await page.goto("/notes/examens");
  await page.getByRole("button", { name: "Ajouter un examen" }).click();
  // Nothing is typed: a kind, a subject and a day are picked (D-51).
  const picker = page.locator("#exam-form");
  await pickExamChoice(picker, "Type d'examen", "Partiel");
  await pickExamChoice(picker, "Matière de l'examen", "Maths");
  await picker.getByText("Dans 1 semaine", { exact: true }).click();
  await page.getByRole("button", { name: "Ajouter l'examen" }).click();
  // The exam is in the list, and the « Examens à venir » tile of Mes notes counts down to it.
  await expect(page.getByRole("listitem").filter({ hasText: "Partiel de Maths" })).toBeVisible();
  await page.goto("/notes");
  await expect(
    page.getByRole("list", { name: "Mes notes" }).getByRole("link", { name: /Examens à venir/ }),
  ).toContainText("Dans 7 jours");

  // Simulator (its own page): one more grade at coefficient 1 to reach 14 overall → (12*3 + x)/4 >= 14 → x >= 20.
  await page.goto("/notes/simulateur");
  await page.getByText("Quelle note me faut-il pour atteindre un objectif ?").click();
  await expect(
    page.getByRole("status").filter({ hasText: /pour atteindre|Impossible|garanti/ }),
  ).toBeVisible();

  // Delete subject needs a confirmation.
  const again = await openSubject(page, "Maths");
  await again.getByRole("button", { name: "Supprimer", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Supprimer" }).click();
  // Deleted for real after the 6 s left to undo (D-91): then back to « Mes notes » (D-97).
  await expect(page).toHaveURL(/\/notes$/, { timeout: 15_000 });
  await page.goto("/notes");
  // Back to the first visit (D-90, D-130): no subject left.
  await expect(page.getByRole("region", { name: "Quelles matières as-tu ?" })).toBeVisible();
});
