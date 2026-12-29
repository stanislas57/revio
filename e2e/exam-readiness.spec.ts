import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject, pickExamChoice } from "./support/notes";
import { chooseFreeTimer } from "./support/focus";

// « Prêt à X % » (D-60): real Focus sessions against the advised time. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

test("an exam starts at 0 % and a Focus session in its subject raises it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "ready");
  await addSubject(page, "Maths", "4");
  await page.goto("/notes/examens");
  await page.getByRole("button", { name: "Ajouter un examen" }).click();
  const form = page.locator("#exam-form");
  await pickExamChoice(form, "Type d'examen", "DS");
  await pickExamChoice(form, "Matière de l'examen", "Maths");
  await form.getByText("Dans 1 semaine", { exact: true }).click();
  await page.getByRole("button", { name: "Ajouter l'examen" }).click();

  // One subject takes the whole week (30 min a day = 3 h 30), over 8 days: 4 h advised.
  const exam = page.getByRole("listitem").filter({ hasText: "DS de Maths" });
  await expect(exam).toContainText("Prêt à 0 %");
  await expect(exam).toContainText("0 min révisées sur 4 h conseillées");
  await expect(page.getByText("convention Revio : le temps révisé")).toBeVisible();

  // Réviser asks for no subject (D-71): a session opened from a subject carries it.
  await openSubject(page, "Maths");
  const subjectId = page.url().split("/").pop();
  await page.goto(`/focus?matiere=${subjectId}`);
  await expect(page.getByText("Séance pour Maths")).toBeVisible();
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  const dialog = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(dialog).toBeVisible();
  const advanced = await fetch(`${FAKE_URL}/__test/advance-clock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ minutes: 60 }),
  });
  expect(advanced.ok).toBe(true);
  await dialog.getByRole("button", { name: "Terminer" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);

  await page.goto("/notes/examens");
  const main = page.locator("main");
  await expect(main).toContainText(/Prêt à \d+ %/);
  await expect(main).not.toContainText("Prêt à 0 %");
});
