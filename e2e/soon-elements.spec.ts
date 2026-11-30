import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject } from "./support/notes";

// The elements of the design that have no backend yet: shown « Bientôt » or as samples, every control off; and the two that
// are real (the back arrow, « Réviser N min ce soir »). Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("agenda: the unbuilt elements are marked and off, the back arrow is real", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "soon");

  await page.goto("/agenda?vue=semaine");
  const row = page.getByRole("region", { name: "Bientôt dans l'emploi du temps" });
  await expect(row).toContainText("Bientôt");
  for (const name of [/Synchroniser mon ENT/, /Valider mes cours/, /Réviser avec un binôme/]) {
    await expect(row.getByRole("button", { name })).toBeDisabled();
  }
  await expect(page.getByRole("group", { name: /Binôme \(exemple/ })).toContainText("Données d'exemple");

  // Day and month: a round arrow leads back to the week.
  await page.goto("/agenda?vue=jour");
  await expect(page.getByRole("region", { name: /Bientôt dans ta journée/ })).toContainText(
    "Données d'exemple",
  );
  await expect(page.getByRole("button", { name: "Ajouter (bientôt)" })).toBeDisabled();
  await page.getByRole("link", { name: "Retour à la semaine" }).click();
  await expect(page).toHaveURL(/vue=semaine/);
  await page.goto("/agenda?vue=mois");
  await expect(page.getByRole("list", { name: "Légende" })).toContainText("Joker utilisé");
  await page.getByRole("link", { name: "Retour à la semaine" }).click();
  await expect(page).toHaveURL(/vue=semaine/);
});

test("notes: the unbuilt elements are marked and off, « Réviser N min ce soir » opens Focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "soon2");
  await addSubject(page, "Maths", "4");

  await page.goto("/notes");
  const period = page.getByRole("group", { name: "Période (bientôt)" });
  await expect(period.getByRole("button", { name: "Trimestre 1" })).toBeDisabled();
  // « Prêt à — » sits under an exam, so one is needed.
  await page.getByRole("button", { name: "Ajouter un examen" }).click();
  await page.locator("#exam-form").getByText("DS", { exact: true }).click();
  await page.locator("#exam-form").getByText("Dans 1 semaine", { exact: true }).click();
  await page.getByRole("button", { name: "Ajouter l'examen" }).click();
  await expect(page.getByText("Prêt à —").first()).toBeVisible();
  const revise = page.getByRole("link", { name: /^Réviser \d+ min ce soir$/ });
  await expect(revise).toHaveAttribute("href", "/focus");
  await revise.click();
  await expect(page).toHaveURL(/\/focus/);

  await page.goto("/notes/importer");
  await expect(page.getByRole("button", { name: "Envoyer depuis mon téléphone (bientôt)" })).toBeDisabled();

  await page.goto("/notes/scenarios");
  await expect(page.getByRole("region", { name: /Trois rythmes de révision \(exemple/ })).toContainText(
    "Données d'exemple",
  );
  await expect(page.getByRole("button", { name: "Appliquer le scénario réaliste (bientôt)" })).toBeDisabled();
});
