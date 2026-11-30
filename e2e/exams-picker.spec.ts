import { expect, test } from "@playwright/test";
import { addSubject } from "./support/notes";
import { newAccount } from "./support/new-account";
import { parisDatePlus, parisToday } from "./support/dates";

// Connected scenario (fake Supabase server): « Ajouter un examen » without typing (D-50).
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("exams: pick a kind, a subject and a day on the calendar, nothing is typed", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "exam");
  await addSubject(page, "Anglais", "3");
  await page.goto("/notes/examens");
  await page.getByRole("button", { name: "Ajouter un examen" }).click();

  const add = page.getByRole("button", { name: "Ajouter l'examen" });
  await expect(add).toBeDisabled();
  // No text field in the form: everything is a choice.
  await expect(page.locator("#exam-form input:not([type=radio])")).toHaveCount(0);

  await page.getByText("Oral", { exact: true }).click();
  await expect(add).toBeDisabled(); // a day is still missing
  await page.getByText("Anglais", { exact: true }).click();

  // A past day cannot be picked (the calendar starts on the Monday of this week: on a Monday there is none to try).
  const long = (d: Date) =>
    new Intl.DateTimeFormat("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(d);
  const weekday = (new Date(`${parisToday()}T00:00:00Z`).getUTCDay() + 6) % 7;
  if (weekday > 0) {
    const yesterday = new Date(`${parisDatePlus(-1)}T00:00:00Z`);
    await expect(page.getByRole("radio", { name: new RegExp(`^${long(yesterday)}`) })).toBeDisabled();
  }
  const in5 = new Date(`${parisDatePlus(5)}T00:00:00Z`);
  await page.getByRole("radio", { name: new RegExp(`^${long(in5)}, dans 5 jours`) }).check({ force: true });
  await expect(page.getByRole("status").filter({ hasText: "Oral d'Anglais" })).toContainText("dans 5 jours");

  await add.click();
  const exam = page.getByRole("listitem").filter({ hasText: "Oral d'Anglais" });
  await expect(exam).toBeVisible();
  await expect(exam).toContainText("J-");
});
