import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Adds a subject on « Importer ou ajouter des matières » and checks it in « Matières et notes ». Waits for the form to
 * be emptied (the sign that the server accepted it) before leaving the page.
 */
export async function addSubject(page: Page, name: string, coefficient?: string): Promise<void> {
  await page.goto("/notes/importer#ajouter-matiere");
  await page.getByLabel("Nom de la matière").fill(name);
  if (coefficient) await page.getByLabel("Coefficient", { exact: true }).fill(coefficient);
  await page.getByRole("button", { name: "Enregistrer la matière" }).click();
  await expect(page.getByLabel("Nom de la matière")).toHaveValue("");
  await page.goto("/notes/matieres");
  await expect(
    page
      .locator("a")
      .filter({ hasText: new RegExp(`^${name}`) })
      .first(),
  ).toBeAttached();
}

/** Opens the page of a subject (from « Matières et notes ») and returns its card. */
export async function openSubject(page: Page, name: string): Promise<Locator> {
  await page.goto("/notes/matieres");
  await page
    .getByRole("link", { name: new RegExp(`^${name}`) })
    .first()
    .click();
  await expect(page).toHaveURL(/\/notes\/matieres\/[0-9a-f-]{36}$/);
  return page.locator("[data-slot=card]").filter({ hasText: name }).first();
}

/** The exam form's dropdowns (D-94): pick an option, then « Continuer » (a pick with the mouse moves on by itself). */
export async function pickExamChoice(
  form: Locator,
  label: "Type d'examen" | "Matière de l'examen",
  option: string,
): Promise<void> {
  await form.getByLabel(label).selectOption({ label: option });
  await form.getByRole("button", { name: "Continuer" }).click();
}
