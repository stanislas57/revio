import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";

// The simulator's subject tiles and the scenario proposals as cards. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

async function accountWithTwoSubjects(page: import("@playwright/test").Page, prefix: string) {
  await newAccount(page, prefix);
  await addSubject(page, "Maths", "1");
  const card = await openSubject(page, "Maths");
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill("10");
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText("10/20")).toBeVisible();
  await addSubject(page, "Anglais", "1");
}

test("simulator: the subjects are a grid of radio tiles, one is chosen at a time", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await accountWithTwoSubjects(page, "simt");
  await page.goto("/notes/simulateur");

  // A dropdown (D-94): each option says the average and the coefficient.
  // The coloured subject dropdown (D-103): each line says the average and the coefficient.
  const pick = page.getByLabel("Matière du prochain contrôle");
  await expect(pick).toContainText("Maths");
  await pick.click();
  await expect(page.getByRole("option", { name: /Anglais$/ })).toContainText(/coef\. /);
  await page.getByRole("option", { name: /Anglais$/ }).click();
  await expect(pick).toContainText("Anglais");
  await expect(page.getByLabel(/^Ta note au prochain contrôle de Anglais/)).toBeVisible();
  // Nothing overflows on a phone.
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("scenarios: proposals are cards computed from the grades; a card opens the simulator at that grade", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await accountWithTwoSubjects(page, "scp");
  // A goal of 14 for the whole average.
  await page.goto("/notes");
  // The objective is folded (D-63): open it.
  await page.getByText("Mon objectif de moyenne").click();
  await page.getByLabel("Objectif de moyenne (/20)").fill("14");
  await page
    .locator("form", { has: page.locator("#target") })
    .getByRole("button", { name: "Enregistrer" })
    .click();
  await expect(page.getByRole("region", { name: "Ma moyenne générale" })).toContainText("Il te manque");

  await page.goto("/notes/scenarios");
  const reach = page.getByRole("list", { name: "Note à obtenir" });
  // Maths holds the only grade (10), Anglais has none: the grade to get in Maths for 14 of overall average is shown.
  const card = reach.getByRole("listitem").filter({ hasText: "Maths" });
  await expect(card).toContainText("Pour atteindre 14 de moyenne générale");
  await expect(card).toContainText("à obtenir au prochain contrôle");

  // What a few grades would give, and one can be kept as a scenario.
  const whatIf = page.getByRole("list", { name: "Et si tu avais…" });
  await expect(whatIf.getByRole("listitem")).toHaveCount(3);
  await whatIf
    .getByRole("listitem")
    .first()
    .getByRole("button", { name: "Enregistrer comme scénario" })
    .click();
  await expect(page.getByRole("heading", { name: "Mes scénarios (1/20)" })).toBeVisible();

  // « Essayer dans le simulateur » opens the simulator on that subject and that grade.
  await card.getByRole("link", { name: /Essayer dans le simulateur/ }).click();
  await expect(page).toHaveURL(/\/notes\/simulateur\?matiere=.*&note=/);
  await expect(page.getByLabel("Matière du prochain contrôle")).toContainText("Maths");
  await expect(page.getByLabel(/^Ta note au prochain contrôle/)).toHaveAttribute("aria-valuetext", /sur 20/);
});
