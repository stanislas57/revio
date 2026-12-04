import { expect, test } from "@playwright/test";
import { addSubject } from "./support/notes";
import { newAccount } from "./support/new-account";
import { parisDatePlus, parisToday } from "./support/dates";

// Connected scenario (fake Supabase server): « Ajouter un examen » without typing (D-51).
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
  await expect(
    page.locator("#exam-form").locator("textarea, input[type=text], input[type=date]"),
  ).toHaveCount(0);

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
  // Picking a day moves on to the hour (D-80): the calendar leaves, so a click (not `check`, which re-reads the box).
  await page.getByRole("radio", { name: new RegExp(`^${long(in5)}, dans 5 jours`) }).click({ force: true });
  await expect(page.getByRole("status").filter({ hasText: "Oral d'Anglais" })).toContainText("dans 5 jours");

  // The hours are optional: unknown by default, two sliders once the box is unchecked (8 h → 10 h to start with).
  await expect(page.locator("#exam-form input[type=range]")).toHaveCount(0);
  await page.getByText("Heure pas encore connue").click();
  await expect(page.getByRole("slider", { name: "Début" })).toHaveAttribute("aria-valuetext", "8 h");
  await page.getByRole("slider", { name: "Fin" }).press("ArrowRight");

  await add.click();
  const exam = page.getByRole("listitem").filter({ hasText: "Oral d'Anglais" });
  await expect(exam).toBeVisible();
  await expect(exam).toContainText("J-");
  await expect(exam).toContainText("8:00 – 10:15");

  // The agenda reads the same hours.
  await page.goto("/agenda?vue=mois");
  await expect(page.getByRole("region", { name: "À venir" })).toContainText("8:00 – 10:15");
});

test("one question at a time: each appears after the previous one, and going back keeps the answers", async ({
  page,
}) => {
  await newAccount(page, "steps");
  await addSubject(page, "Physique", "2");
  await page.goto("/notes/examens");
  await page.getByRole("button", { name: "Ajouter un examen" }).click();
  const form = page.locator("#exam-form");
  const legend = form.locator("legend");

  await expect(legend).toHaveText(/Quel examen \?/);
  await expect(form.getByText("Physique", { exact: true })).toHaveCount(0);
  await form.getByText("Contrôle", { exact: true }).click();
  await expect(legend).toHaveText(/Quelle matière \?/);
  await expect(legend).toBeFocused();
  await form.getByText("Physique", { exact: true }).click();
  await expect(legend).toHaveText(/Quel jour \?/);

  // Back one step: the subject is still chosen; the answers above lead to any question.
  await form.getByRole("button", { name: "Retour" }).click();
  await expect(legend).toHaveText(/Quelle matière \?/);
  await expect(form.getByRole("radio", { name: "Physique" })).toBeChecked();
  await form.getByRole("button", { name: /^Quel examen \? Contrôle/ }).click();
  await expect(legend).toHaveText(/Quel examen \?/);

  // With the keyboard, arrows only select; « Continuer » moves on.
  await form.getByRole("radio", { name: "Contrôle" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(legend).toHaveText(/Quel examen \?/);
  await form.getByRole("button", { name: "Continuer" }).click();
  await expect(legend).toHaveText(/Quelle matière \?/);
  await form.getByRole("button", { name: "Continuer" }).click();
  await form.getByText("Demain", { exact: true }).click();
  await expect(legend).toHaveText(/Quelle heure \?/);
  await expect(page.getByRole("button", { name: "Ajouter l'examen" })).toBeEnabled();
});
