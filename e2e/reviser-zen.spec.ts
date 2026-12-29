import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";
import { advanceClock, befriend } from "./support/social";

// Réviser in zen mode (D-118): the big number, the small square of the subjects, « Ma soirée organisée » that chains
// its blocks, the priorities, and the one-line « Rejoindre ». Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

async function grade(page: Page, subject: string, value: string) {
  const card = await openSubject(page, subject);
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill(value);
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText(`${value}/20`)).toBeVisible();
}

test("the big number and the subject square pick what « Lancer » starts", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "zen");
  await addSubject(page, "Maths", "4");
  await addSubject(page, "Anglais", "2");
  await page.goto("/focus");
  const start = page.locator("#nouvelle-seance");
  const durations = start.getByRole("group", { name: "Combien de temps ?" });
  await expect(durations.getByRole("radio", { name: "45 min" })).toBeChecked();
  await expect(start.getByRole("button", { name: "Lancer 45 min" })).toBeVisible();

  // Scrolling the wheel picks the number in the middle.
  const wheel = durations.locator("div").first();
  await wheel.evaluate((el) => el.scrollTo({ top: 80 * 5 }));
  await expect(durations.getByRole("radio", { name: "1 h 30" })).toBeChecked();
  await expect(start.getByRole("button", { name: "Lancer 1 h 30" })).toBeVisible();

  // Swiping the square picks the subject in it.
  const square = start.getByRole("radiogroup", { name: "Quelle matière ?" });
  const box = (await square.boundingBox())!;
  expect(Math.round(box.width)).toBe(116);
  expect(Math.round(box.height)).toBe(116);
  await square.evaluate((el) => el.scrollTo({ left: 116 }));
  await expect(square.getByRole("radio").nth(1)).toBeChecked();
  await expect(start).toContainText("Séance pour");

  await start.getByRole("button", { name: "Lancer 1 h 30" }).click();
  await expect(page.getByRole("dialog", { name: "Séance en plein écran" })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("the priorities rank the subjects, and the evening chains its blocks with a pause", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const username = await newAccount(page, "soiree");
  await addSubject(page, "Maths", "4");
  await addSubject(page, "Anglais", "2");
  await grade(page, "Maths", "6");
  await grade(page, "Anglais", "16");
  await page.goto("/focus");

  const priorities = page.getByRole("region", { name: "Conseils Revio · Priorités" });
  await expect(priorities.getByRole("listitem").first()).toContainText("Maths");
  await expect(priorities.getByRole("listitem").first()).toContainText("🔥 urgent");
  // Only the subjects that need work: Anglais is above its goal.
  await expect(priorities.getByRole("listitem")).toHaveCount(1);
  await expect(priorities).not.toContainText("Anglais");
  await expect(priorities).toContainText("convention Revio");

  // Only a proposal until asked (D-118).
  await expect(page.getByRole("region", { name: "Ma soirée organisée" })).toHaveCount(0);
  await page.getByRole("button", { name: "Générer ma soirée de révision organisée" }).click();
  const evening = page.getByRole("region", { name: "Ma soirée organisée" });
  const steps = evening.getByRole("list", { name: "Étapes de la soirée" }).getByRole("listitem");
  await expect(steps).toHaveCount(4);
  await expect(steps.nth(0)).toContainText("Maths · 25 min");
  await expect(steps.nth(1)).toContainText("Pause · 5 min");
  await expect(steps.nth(2)).toContainText("Anglais · 20 min");
  await expect(steps.nth(3)).toContainText("Récap flash");
  await evening.getByText("30 min", { exact: true }).click();
  await expect(steps).toHaveCount(2);
  await evening.getByText("1 h 15", { exact: true }).click();
  await expect(steps).toHaveCount(6);
  await evening.getByText("55 min", { exact: true }).click();
  await expect(evening).toContainText("convention Revio");

  // The first block starts at once, with its subject and its time.
  await evening.getByRole("button", { name: "Lancer ma soirée" }).click();
  const dialog = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(dialog).toBeVisible();
  await expect(page.locator('[aria-label="Séance en cours"]')).toContainText("Maths");
  // The block is done (the clock of the fake server moves 25 min): « Terminer » credits it.
  await advanceClock(username, 26);
  await page.reload();
  const finish = page
    .getByRole("dialog", { name: "Séance en plein écran" })
    .getByRole("button", { name: "Terminer" });
  await finish.or(page.getByText("Séance terminée")).first().waitFor();
  if (await finish.isVisible()) await finish.click();
  await expect(page).toHaveURL(/\/focus\/seance\//);

  // Its summary offers the pause, then the next block.
  const next = page.getByRole("region", { name: "Ma soirée organisée" });
  await expect(next).toContainText("Pause : encore");
  await expect(next).toContainText("Ensuite : Anglais, 20 min.");
  await next.getByRole("button", { name: /Lancer Anglais · 20 min/ }).click();
  await expect(page).toHaveURL(/\/focus$/);
  await expect(page.getByRole("dialog", { name: "Séance en plein écran" })).toBeVisible();
  await expect(page.locator('[aria-label="Séance en cours"]')).toContainText("Anglais");
});

test("a friend revising now shows as one small « Rejoindre » line", async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  await newAccount(a, "zja");
  const bName = await newAccount(b, "zjb");
  await befriend(a, b, bName);

  await a.goto("/focus");
  await expect(a.getByRole("button", { name: /^Rejoindre / })).toHaveCount(0);

  await b.goto("/focus");
  await b.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(b.getByRole("dialog", { name: "Séance en plein écran" })).toBeVisible();

  await a.goto("/focus");
  await expect(a.getByText("révise maintenant")).toBeVisible();
  await a.getByRole("button", { name: /^Rejoindre / }).click();
  await expect(a.getByRole("dialog", { name: "Séance en plein écran" })).toBeVisible();
});
