import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";

async function grade(page: Page, subject: string, value: string) {
  const card = await openSubject(page, subject);
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill(value);
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText(`${value}/20`)).toBeVisible();
}

test.use({ viewport: { width: 390, height: 844 } });

test("« Modifier mon objectif » opens the goal field, every time it is tapped", async ({ page }) => {
  await newAccount(page, "goal");
  await addSubject(page, "Maths");
  await page.goto("/notes");
  const field = page.getByLabel("Objectif de moyenne (/20)");
  await expect(field).toBeHidden();
  await page.getByRole("link", { name: /Choisir mon objectif|Modifier mon objectif/ }).click();
  await expect(field).toBeVisible();
  await expect(field).toBeFocused();
  await field.fill("15");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("link", { name: "Modifier mon objectif" })).toBeVisible();
  // Closed again, a second tap opens it again (the address already ends with #target).
  await page.getByText("Mon objectif de moyenne").click();
  await expect(field).toBeHidden();
  await page.getByRole("link", { name: "Modifier mon objectif" }).click();
  await expect(field).toBeVisible();
});

test("the evening advice under each subject is never cut: a long line scrolls", async ({ page }) => {
  await newAccount(page, "eve");
  await addSubject(page, "Mathématiques", "4");
  await addSubject(page, "Anglais", "2");
  await grade(page, "Math", "6");
  await grade(page, "Anglais", "9");
  await page.goto("/focus");
  await page.getByRole("button", { name: "Générer ma soirée de révision organisée" }).click();
  const evening = page.getByRole("region", { name: "Ma soirée organisée" });
  const steps = evening.getByRole("list", { name: "Étapes de la soirée" }).getByRole("listitem");
  await expect(steps.first()).toBeVisible();
  // Every advice is whole in the page (nothing cut with « … »), and the long ones move.
  const lines = evening.locator(".revio-marquee-track");
  const n = await lines.count();
  expect(n).toBeGreaterThan(0);
  let scrolling = 0;
  for (let i = 0; i < n; i++) {
    const line = lines.nth(i);
    const fits = await line.evaluate((el) => el.scrollWidth <= (el.parentElement?.clientWidth ?? 0) + 1);
    const moves = await line.evaluate((el) => el.classList.contains("is-scrolling"));
    expect(fits || moves).toBe(true);
    if (moves) scrolling++;
  }
  expect(scrolling).toBeGreaterThan(0);
});
