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

/**
 * The coloured subject dropdown (D-103): opens it and clicks the subject's line. `name` is the subject's name (the
 * line's emoji is decorative); the closed field then shows that name.
 */
export async function pickSubject(scope: Page | Locator, label: string, name: string): Promise<void> {
  await scope.getByLabel(label, { exact: true }).click();
  const page = "goto" in scope ? scope : scope.page();
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await page.getByRole("option", { name: new RegExp(`(^|\\s)${escaped}$`) }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
}

/**
 * The exam form's dropdowns (D-94): the type is a native dropdown, then « Continuer »; the subject is the coloured
 * subject dropdown (D-103), where a pick moves on by itself.
 */
export async function pickExamChoice(
  form: Locator,
  label: "Type d'examen" | "Matière de l'examen",
  option: string,
): Promise<void> {
  if (label === "Matière de l'examen") return pickSubject(form, label, option);
  await form.getByLabel(label).selectOption({ label: option });
  await form.getByRole("button", { name: "Continuer" }).click();
}
