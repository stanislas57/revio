import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { openThreeDays } from "./support/focus";
import { addSubject, pickExamChoice } from "./support/notes";

// « Conseils Revio pour 3 jours » follows « Examens à venir » (D-104). Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("an exam added tomorrow shows in the advice, and leaves it once deleted", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "advx");
  await addSubject(page, "Maths", "4");
  await page.goto("/focus");
  await openThreeDays(page);
  const advice = page.getByRole("region", { name: "Conseils Revio pour 3 jours" });
  await expect(advice).toContainText("Convention Revio");
  await expect(advice).not.toContainText("Examen proche");
  await expect(advice.getByRole("link", { name: /DS · Maths/ })).toHaveCount(0);

  await page.goto("/notes/examens");
  await page.getByRole("button", { name: "Ajouter un examen" }).click();
  const form = page.locator("#exam-form");
  await pickExamChoice(form, "Type d'examen", "DS");
  await pickExamChoice(form, "Matière de l'examen", "Maths");
  await form.getByText("Demain", { exact: true }).click();
  await page.getByRole("button", { name: "Ajouter l'examen" }).click();
  await expect(page.getByRole("button", { name: /^Supprimer l'examen DS/ })).toBeVisible();

  // Back on Réviser: tomorrow has the exam, one tap from the calendar, and Maths is advised for it.
  await page.goto("/focus");
  await openThreeDays(page);
  const tomorrow = advice.getByRole("list", { name: "Examens : Demain" });
  await expect(tomorrow.getByRole("link", { name: /DS de Maths · Maths/ })).toHaveAttribute(
    "href",
    "/notes/examens",
  );
  await expect(advice).toContainText("Examen proche");
  await expect(advice).toContainText("Examen le lendemain");

  // Deleted in « Examens à venir »: gone from the advice too.
  await page.goto("/notes/examens");
  await page.getByRole("button", { name: /^Supprimer l'examen DS/ }).click();
  await expect(page.getByRole("button", { name: /^Supprimer l'examen DS/ })).toHaveCount(0);
  await page.goto("/focus");
  await openThreeDays(page);
  await expect(advice.getByRole("list", { name: "Examens : Demain" })).toHaveCount(0);
  await expect(advice).not.toContainText("Examen proche");
});
