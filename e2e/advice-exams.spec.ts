import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, pickExamChoice } from "./support/notes";

// The priorities of Réviser follow « Examens à venir » (D-104, D-118). Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("an exam added tomorrow makes its subject urgent, and leaves the priorities once deleted", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "advx");
  await addSubject(page, "Maths", "4");
  await page.goto("/focus");
  const priorities = page.getByRole("region", { name: "Conseils Revio · Priorités" });
  await expect(priorities).toContainText("convention Revio");
  await expect(priorities).not.toContainText("examen demain");

  await page.goto("/notes/examens");
  await page.getByRole("button", { name: "Ajouter un examen" }).click();
  const form = page.locator("#exam-form");
  await pickExamChoice(form, "Type d'examen", "DS");
  await pickExamChoice(form, "Matière de l'examen", "Maths");
  await form.getByText("Demain", { exact: true }).click();
  await page.getByRole("button", { name: "Ajouter l'examen" }).click();
  await expect(page.getByRole("button", { name: /^Supprimer l'examen DS/ })).toBeVisible();

  // Back on Réviser: Maths is urgent, with its exam tomorrow.
  await page.goto("/focus");
  const maths = priorities.getByRole("listitem").filter({ hasText: "Maths" });
  await expect(maths).toContainText("🔥 urgent");
  await expect(maths).toContainText("examen demain");

  // Deleted in « Examens à venir »: gone from the priorities too.
  await page.goto("/notes/examens");
  await page.getByRole("button", { name: /^Supprimer l'examen DS/ }).click();
  await expect(page.getByRole("button", { name: /^Supprimer l'examen DS/ })).toHaveCount(0);
  await page.goto("/focus");
  await expect(priorities).toBeVisible();
  await expect(priorities).not.toContainText("examen demain");
});
