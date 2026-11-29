import { expect, test } from "@playwright/test";
import { addSubject, openSubject } from "./support/notes";
import { newAccount } from "./support/new-account";

test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("scenario simulator: several hypothetical grades, save, reload, load, delete; time split", async ({
  page,
}) => {
  await newAccount(page, "scn");
  await addSubject(page, "Maths", "2");
  const card = await openSubject(page, "Maths");
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill("10");
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText("10/20")).toBeVisible();

  // The simulator and the scenarios have their own page.
  await page.goto("/notes/simulateur");
  // With no saved scenario yet, the builder is already open.

  // Two hypothetical grades in the same subject: (10 + 18 + 14) / 3 = 14.
  await page.getByLabel("Note", { exact: true }).last().fill("18");
  await page.getByRole("button", { name: "Ajouter une note" }).last().click();
  await page.locator("#sc-value-2").fill("14");
  await expect(page.getByText(/Moyenne générale :/)).toContainText("14,00");

  // Saved scenarios are stored in the database: they survive a reload.
  await page.getByLabel("Nom du scénario").fill("Plan A");
  await page.getByRole("button", { name: "Enregistrer ce scénario" }).click();
  await expect(page.getByRole("heading", { name: "Mes scénarios (1/20)" })).toBeAttached();
  await page.reload();
  const saved = page.getByRole("listitem").filter({ hasText: "Plan A" });
  await expect(saved).toContainText("2 notes");
  await expect(saved).toContainText("14,0"); // the average this scenario would give: (10 + 18 + 14) / 3
  await saved.getByRole("button", { name: "Charger" }).click();
  await expect(page.locator("#sc-value-1")).toHaveValue("18");
  await page.getByRole("button", { name: "Supprimer le scénario Plan A" }).click();
  await expect(page.getByRole("heading", { name: "Mes scénarios (0/20)" })).toBeVisible();

  // The real grade is untouched by the hypotheses.
  const same = await openSubject(page, "Maths");
  await expect(same.getByText("10/20")).toBeVisible();

  // Time split (its own page): three modes, always adding up to the time available.
  await page.goto("/notes/temps");
  await page.getByText("Répartir autrement").click();
  await page.getByLabel("Heures disponibles").fill("2");
  for (const mode of ["Selon mes priorités", "Équilibré", "Rentabilité de la moyenne"]) {
    await page.locator("#tp-mode").selectOption({ label: mode });
    await page.getByRole("button", { name: "Répartir", exact: true }).click();
    await expect(page.getByLabel("Temps pour Maths", { exact: true })).toHaveText("2 h");
  }
  await expect(page.getByText(/pas une prévision/).first()).toBeVisible();
});
