import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";

// « Aujourd'hui » (D-127): the home tab says the one thing to do now, and starts it. Connected scenario: docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

async function grade(page: Page, subject: string, value: string) {
  const card = await openSubject(page, subject);
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill(value);
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText(`${value}/20`)).toBeVisible();
}

test("a new account starts on « Aujourd'hui », with where to begin and a free session", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "today0");
  await page.goto("/accueil");
  await expect(page.getByRole("heading", { level: 1, name: "Aujourd'hui" })).toBeVisible();
  await expect(page.getByText(/^Salut /)).toBeVisible();
  await expect(page.getByRole("link", { name: /Commence ici/ })).toHaveAttribute("href", "/notes");
  const next = page.getByRole("region", { name: "Ta prochaine action" });
  await expect(next).toContainText("Séance libre · 15 min");
  const goal = page.getByRole("region", { name: "Objectif du jour" });
  await expect(goal.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  await expect(page.getByRole("link", { name: /Voir ma forêt|Ta première séance/ })).toHaveAttribute(
    "href",
    "/profil/foret",
  );
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await expect(nav.locator('a[aria-current="page"]')).toHaveText("Aujourd'hui");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("the next action is the subject furthest from its goal, and « Lancer maintenant » starts it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "today1");
  await addSubject(page, "Maths", "4");
  await addSubject(page, "Anglais", "2");
  await grade(page, "Maths", "6");
  await grade(page, "Anglais", "16");
  await page.goto("/accueil");
  const next = page.getByRole("region", { name: "Ta prochaine action" });
  await expect(next).toContainText("Maths · 25 min");
  await expect(next).toContainText("tu es à 6");
  await expect(next).toContainText("convention Revio");
  await expect(page.getByRole("link", { name: /Commence ici/ })).toHaveCount(0);

  await next.getByRole("button", { name: "Lancer Maths · 25 min" }).click();
  await expect(page).toHaveURL(/\/focus$/);
  await expect(page.getByRole("dialog", { name: "Séance en plein écran" })).toBeVisible();
  await expect(page.locator('[aria-label="Séance en cours"]')).toContainText("Maths");

  // Back on « Aujourd'hui », the running session is what to do.
  await page.goto("/accueil");
  await expect(next).toContainText("Ta séance est en cours");
  await expect(next.getByRole("link", { name: "Reprendre ma séance" })).toHaveAttribute("href", "/focus");
});
