import { expect, test, type Page } from "@playwright/test";
import { chooseFreeTimer } from "./support/focus";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";

// Célébrations (D-78): a light burst of confetti (canvas-confetti draws on a canvas added to <body>) and a short
// pulse on what was accomplished; off with reduced motion or with Profil > Apparence > « Célébrations ».
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

async function addGrade(page: Page, value: string) {
  const card = await openSubject(page, "Maths");
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill(value);
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText(`${value}/20`)).toBeVisible();
  return card;
}

const confetti = (page: Page) => page.locator("body > canvas");

test("adding a grade is celebrated, and « Célébrations » turns it off on this device", async ({ page }) => {
  await newAccount(page, "celeb");
  await addSubject(page, "Maths");

  // Default: confetti and a pulse on the subject card.
  const card = await addGrade(page, "14");
  await expect(card).toHaveClass(/celebrate-pulse/);
  await expect(confetti(page)).toBeAttached();

  // Turn it off in Profil > Apparence.
  await page.goto("/profil#apparence");
  const toggle = page.getByRole("switch", { name: "Célébrations" });
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await page.reload();
  await expect(page.getByRole("switch", { name: "Célébrations" })).toHaveAttribute("aria-checked", "false");

  await addGrade(page, "15");
  await expect(confetti(page)).toHaveCount(0);
});

test("nothing is celebrated with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await newAccount(page, "celebrm");
  await addSubject(page, "Maths");
  await addGrade(page, "12");
  await expect(confetti(page)).toHaveCount(0);
});

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

test("a finished session is celebrated once, not again on reload", async ({ page }) => {
  const username = await newAccount(page, "celebs");
  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  const res = await fetch(`${FAKE_URL}/__test/advance-clock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ minutes: 12, username }),
  });
  expect(res.ok, "the fake server must be started with --test-clock").toBe(true);
  await page.reload();
  await page
    .getByRole("dialog", { name: "Séance en plein écran" })
    .getByRole("button", { name: "Terminer" })
    .click();
  await expect(page).toHaveURL(/\/focus\/seance\//);

  await expect(page.locator('[data-celebrate="session"]')).toBeVisible();
  await expect(confetti(page)).toBeAttached();
  // canvas-confetti removes its canvas when the burst ends; a reload of the recap does not replay it.
  await expect(confetti(page)).toHaveCount(0, { timeout: 10_000 });
  await page.reload();
  await expect(page.locator('[data-celebrate="session"]')).toBeVisible();
  await page.waitForTimeout(800);
  await expect(confetti(page)).toHaveCount(0);
});
