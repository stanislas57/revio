import { expect, test, type Page } from "@playwright/test";
import { chooseFreeTimer } from "./support/focus";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";

// Variant B (D-92): Réviser suggests a subject and shows the tree each duration grows; the forest shows this week's
// garden and the next rare tree. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

async function grade(page: Page, subject: string, value: string) {
  const card = await openSubject(page, subject);
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill(value);
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText(`${value}/20`)).toBeVisible();
}

test("Réviser suggests the subject furthest below its goal and shows the tree to win", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "revb");
  await addSubject(page, "Maths", "4");
  await addSubject(page, "Anglais", "2");
  await grade(page, "Maths", "8");
  await grade(page, "Anglais", "15");

  await page.goto("/focus");
  // The small square of the subjects (D-118): the suggested one first and chosen.
  const subject = page.getByRole("radiogroup", { name: "Quelle matière ?" });
  await expect(subject.getByRole("radio").first()).toHaveAccessibleName("Maths");
  await expect(subject.getByRole("radio", { name: "Maths" })).toBeChecked();
  const start = page.locator("#nouvelle-seance");
  await expect(start).toContainText("Séance pour Maths");

  await expect(start).toContainText("la plus loin de ton objectif (convention Revio)");

  // The tree each duration grows, said under the big number (D-94, D-118).
  const durations = page.getByRole("group", { name: "Combien de temps ?" });
  await expect(start).toContainText("À la fin : arbre dans ta forêt.");
  await durations.getByText("25", { exact: true }).click();
  await expect(start).toContainText("À la fin : arbuste dans ta forêt.");
  await expect(page.getByRole("button", { name: "Lancer 25 min" })).toBeVisible();
  await durations.getByText("Libre", { exact: true }).click();
  await expect(start).toContainText("pousse dès 10 min");

  // The arrows of the square go through the subjects, « Libre » (no subject) last.
  await start.getByRole("button", { name: "Matière suivante" }).click();
  await expect(subject.getByRole("radio", { name: "Anglais" })).toBeChecked();
  await start.getByRole("button", { name: "Matière suivante" }).click();
  await expect(subject.getByRole("radio", { name: "Sans matière" })).toBeChecked();
  await expect(page.locator("#nouvelle-seance")).toContainText("Séance sans matière");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("a finished session plants a tree in this week's garden, with the next rare tree", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await newAccount(page, "garden");
  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  const dialog = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(dialog).toBeVisible();
  const advanced = await fetch(`${FAKE_URL}/__test/advance-clock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ minutes: 30 }),
  });
  expect(advanced.ok).toBe(true);
  await dialog.getByRole("button", { name: "Terminer" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
  await page.getByRole("link", { name: "Voir ma forêt" }).click();

  const garden = page.getByRole("region", { name: "Mon jardin cette semaine" });
  await expect(garden).toContainText("1 arbre");
  await expect(
    garden.getByRole("list", { name: "Les jours de la semaine" }).getByRole("listitem"),
  ).toHaveCount(7);
  await expect(garden.locator('[aria-current="date"]')).toHaveCount(1);
  await expect(garden).toContainText("Prochain arbre rare");
  await expect(page.getByRole("link", { name: "Planter un nouvel arbre" })).toHaveAttribute("href", "/focus");
  // « Mon jardin cette semaine » comes first, then « Ma forêt » moved from Réviser (D-122).
  const card = page.getByRole("region", { name: "Ma forêt" });
  await expect(card).toContainText("Arbres plantés");
  await expect(card.getByTestId("forest-scene").locator("[data-tree='tree']")).toHaveCount(1);
  await expect(card).toContainText("XP au total");
  await expect(card.getByRole("link", { name: "Voir toute ma forêt" })).toHaveCount(0);
  const titles = await page.locator("main h2").allTextContents();
  expect(titles.indexOf("Mon jardin cette semaine")).toBeLessThan(titles.indexOf("Ma forêt"));
  await expect(page.getByRole("link", { name: "Retour au profil" })).toHaveCount(0);
});
