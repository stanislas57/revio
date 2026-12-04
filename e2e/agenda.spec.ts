import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./support/new-account";
import { agendaWeek } from "./support/dates";

// Connected scenario (fake Supabase server): see docs/E2E.md. Skipped without E2E_CONNECTED.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("agenda: add, repeat, conflict, edit, views, delete", async ({ page }) => {
  await page.goto("/connexion");
  await page.getByRole("button", { name: /Inscris-toi/ }).click();
  await page
    .getByLabel("E-mail")
    .fill(`agenda-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`);
  await page.getByLabel("Mot de passe").fill("Test-Orbite-2026!");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await page.getByLabel("Pseudo").fill(`ag_${Math.random().toString(36).slice(2, 10)}`);
  await page.getByRole("button", { name: "Continuer" }).click();
  await skipOnboarding(page);

  // Work in a week a little ahead (see `agendaWeek`), so the test holds whatever today's date is.
  const week = agendaWeek();
  const monday1 = week.day(0);
  const monday2 = week.day(7);
  await page.goto(`/agenda?vue=semaine&date=${monday1.iso}`);
  await expect(page.getByRole("heading", { name: "Emploi du temps" })).toBeVisible();

  // The detailed form is folded under the quick path: open it.
  await page.getByText("Saisie détaillée").click();
  // The hours are sliders: the end can never be put before the start (it pulls the start with it), so no wrong time is possible.
  await page.getByLabel("Nom", { exact: false }).first().fill("Révision maths");
  const readout = page.getByRole("status").filter({ hasText: `lundi ${monday1.number} ${week.month}` });
  await page.getByLabel("Fin", { exact: true }).fill("1020"); // 17 h
  await expect(page.locator("output").first()).toContainText("16 h 45");
  await expect(page.locator("output").first()).toContainText("17 h");
  await page.getByLabel("Début", { exact: true }).fill("1080"); // 18 h: the end follows
  await expect(page.locator("output").first()).toContainText("18 h");
  await expect(page.locator("output").first()).toContainText("18 h 15");

  // A valid, weekly slot: appears on that Monday and the next one. The date is the one of the page: the first Monday.
  await page.getByLabel("Fin", { exact: true }).fill("1140"); // 19 h
  await expect(readout).toContainText(`lundi ${monday1.number} ${week.month}`);
  // The bottom bar floats over the end of the screen (D-72): the hidden radios are brought to the middle first.
  for (const name of ["Toutes les semaines", "4 semaines"]) {
    const radio = page.getByRole("radio", { name });
    await radio.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await radio.check({ force: true });
  }
  await page.getByRole("button", { name: "Ajouter à l'agenda" }).click();
  // The week grid has one list per day; each card is a link to the day.
  const monday = page.getByRole("list", { name: monday1.long, exact: true });
  await expect(monday.getByRole("link", { name: /Révision maths/ })).toBeVisible();

  // A class overlapping the slot is flagged as a conflict on both.
  await page.getByLabel("Nom", { exact: false }).first().fill("Cours de droit");
  await page.getByRole("radio", { name: "Cours", exact: true }).check({ force: true });
  await page.getByLabel("Fin", { exact: true }).fill("1200"); // 20 h
  await page.getByLabel("Début", { exact: true }).fill("1110"); // 18 h 30
  await page.getByRole("radio", { name: "Une seule fois" }).check({ force: true });
  await page.getByRole("button", { name: "Ajouter à l'agenda" }).click();
  await expect(monday.getByText("chevauche un autre créneau")).toHaveCount(2);

  // Next week shows the repeated slot, without the one-off class.
  await page.getByRole("link", { name: "Période suivante" }).click();
  const nextMonday = page.getByRole("list", { name: monday2.long, exact: true });
  await expect(nextMonday.getByRole("link", { name: /Révision maths/ })).toBeVisible();
  await expect(page.getByText("Cours de droit")).toHaveCount(0);

  // Month view lists the day, which links to the day view.
  await page.getByRole("link", { name: "Mois" }).click();
  await expect(page.getByRole("group", { name: "Mois" })).toBeVisible();
  await page.getByRole("link", { name: new RegExp(`^${monday2.date}, 1 élément$`) }).click();
  await expect(page).toHaveURL(/vue=jour/);
  await expect(page.getByText("Révision maths")).toBeVisible();
  // The day view says it repeats.
  await expect(page.getByText("répété")).toBeVisible();

  // Edit the series, then delete it (the confirmation dialog is accepted).
  await page.getByRole("button", { name: "Modifier Révision maths" }).click();
  await page.getByLabel("Nom", { exact: false }).first().fill("Révision algèbre");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Révision algèbre")).toBeVisible();
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Supprimer Révision algèbre" }).click();
  await expect(page.getByText("Rien de prévu.")).toBeVisible();
});
