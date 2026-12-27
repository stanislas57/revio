import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";

// Deletions (D-91): a confirmation that says what goes and what stays, then 6 s to undo. Connected scenario.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const dialog = (page: Page) => page.getByRole("alertdialog");

async function addGrade(page: Page, card: ReturnType<Page["locator"]>, value: string) {
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill(value);
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText(`${value}/20`)).toBeVisible();
}

test("a grade: confirm, undo brings it back, otherwise it is deleted after 6 s", async ({ page }) => {
  await newAccount(page, "delg");
  await addSubject(page, "Maths", "2");
  const card = await openSubject(page, "Maths");
  await addGrade(page, card, "10");
  await addGrade(page, card, "16");

  await card.getByRole("button", { name: "Supprimer la note" }).first().click();
  await expect(dialog(page).getByRole("region", { name: "Ce qui sera effacé" })).toContainText("10/20");
  await expect(dialog(page).getByRole("region", { name: "Ce qui reste" })).toContainText(
    "1 autre note en Maths",
  );
  // « Garder » closes and changes nothing.
  await dialog(page).getByRole("button", { name: "Garder" }).click();
  await expect(card.getByText("10/20")).toBeVisible();

  await card.getByRole("button", { name: "Supprimer la note" }).first().click();
  await dialog(page).getByRole("button", { name: "Supprimer" }).click();
  await expect(card.getByText("10/20")).toHaveCount(0);
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(card.getByText("10/20")).toBeVisible();
  await page.reload();
  await expect(page.getByText("10/20")).toBeVisible();

  await page.getByRole("button", { name: "Supprimer la note" }).first().click();
  await dialog(page).getByRole("button", { name: "Supprimer" }).click();
  await page.waitForTimeout(7000);
  await page.reload();
  await expect(page.getByText("10/20")).toHaveCount(0);
  await expect(page.getByText("16/20")).toBeVisible();
});

test("a subject: the dialog lists its grades, the page says it can still be undone, then the list", async ({
  page,
}) => {
  await newAccount(page, "dels");
  await addSubject(page, "Physique", "1");
  await addSubject(page, "Anglais", "1");
  const card = await openSubject(page, "Physique");
  await addGrade(page, card, "12");

  await card.getByRole("button", { name: "Supprimer", exact: true }).click();
  const erased = dialog(page).getByRole("region", { name: "Ce qui sera effacé" });
  await expect(erased).toContainText("La matière Physique");
  await expect(erased).toContainText("1 note");
  await expect(dialog(page)).toContainText("archive-la plutôt");
  await dialog(page).getByRole("button", { name: "Supprimer" }).click();

  const status = page.getByRole("status").filter({ hasText: "Matière « Physique » supprimée" });
  await expect(status).toBeVisible();
  // Undo from the page itself.
  await status.getByRole("button", { name: "Annuler" }).click();
  await expect(page.getByText("12/20")).toBeVisible();

  await page.getByRole("button", { name: "Supprimer", exact: true }).click();
  await dialog(page).getByRole("button", { name: "Supprimer" }).click();
  await expect(page).toHaveURL(/\/notes$/, { timeout: 15_000 });
  await expect(page.getByRole("link", { name: /^Physique/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Anglais/ })).toHaveCount(1);
});

test("an imported report is deleted in one click: what it created goes, what was there before stays", async ({
  page,
}) => {
  await newAccount(page, "deli");
  // The import completes « Maths » into « Mathématiques »: the subject from before has that name.
  await addSubject(page, "Mathématiques", "4");
  await page.goto("/notes/importer");
  await page.getByLabel("Ou colle le texte du document").fill("Philosophie coef 3 13,5\nMaths coef 4 15");
  await page.getByRole("button", { name: "Analyser le document" }).click();
  await page.getByRole("button", { name: /^Ajouter (la matière|les \d+ matières)$/ }).click();
  await expect(page.getByText(/1 matière et 2 notes ajoutées/)).toBeVisible();

  await page.goto("/notes/importer");
  const reports = page.getByRole("region", { name: "Mes relevés importés" });
  await expect(reports).toContainText("La matière Philosophie (1 note)");
  await expect(reports).toContainText("1 note ajoutée en Mathématiques");
  await expect(reports).toContainText("Tes autres matières et notes restent");
  // The subject page lists the reports that touched it, also deletable from there (D-97).
  const philo = await openSubject(page, "Philosophie");
  await expect(philo).toBeVisible();
  await expect(page.getByRole("region", { name: "Relevés importés de cette matière" })).toContainText(
    "La matière Philosophie (1 note)",
  );
  await page.goto("/notes/importer");
  // One click, no dialog (D-97); « Annuler » brings it back.
  await reports.getByRole("button", { name: "Supprimer ce relevé" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(reports).toHaveCount(0);
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(reports).toBeVisible();
  await reports.getByRole("button", { name: "Supprimer ce relevé" }).click();
  await expect(reports).toHaveCount(0);
  await page.waitForTimeout(7000);

  await page.goto("/notes/matieres");
  await expect(page.getByRole("link", { name: /^Philosophie/ })).toHaveCount(0);
  const maths = await openSubject(page, "Mathématiques");
  await expect(maths.getByText("15/20")).toHaveCount(0);
  await page.goto("/notes/importer");
  await expect(page.getByRole("region", { name: "Mes relevés importés" })).toHaveCount(0);
});
