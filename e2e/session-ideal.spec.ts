import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";
import { advanceClock, befriend } from "./support/social";

// « Revio idéal » session screen and summary (D-128). Connected scenario: docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

async function grade(page: Page, subject: string, value: string) {
  const card = await openSubject(page, subject);
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill(value);
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText(`${value}/20`)).toBeVisible();
}

test("the session shows its subject, its planned time and the ring; the summary plants the tree and says what is next", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const username = await newAccount(page, "sideal");
  await addSubject(page, "Maths", "4");
  await addSubject(page, "Physique", "2");
  await grade(page, "Maths", "6");
  await grade(page, "Physique", "8");
  await page.goto("/accueil");
  await page.getByRole("button", { name: "Lancer Maths · 25 min" }).click();

  const dialog = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Maths", { exact: true })).toBeVisible();
  await expect(dialog.getByText("sur 25:00")).toBeVisible();
  await expect(dialog.getByText("Ton arbre commence à pousser 🌱")).toBeVisible();
  await expect(dialog.locator("[data-session-ring]")).toBeVisible();
  // Alone: no « révise avec toi » line.
  await expect(dialog.getByText(/avec toi 👊/)).toHaveCount(0);

  await advanceClock(username, 26);
  await page.reload();
  const finish = page
    .getByRole("dialog", { name: "Séance en plein écran" })
    .getByRole("button", { name: "Terminer" });
  await finish.or(page.getByText("Séance terminée")).first().waitFor();
  if (await finish.isVisible()) await finish.click();
  await expect(page).toHaveURL(/\/focus\/seance\//);

  await expect(page.getByRole("heading", { level: 1, name: "Arbre planté !" })).toBeVisible();
  await expect(page.getByText(/^\+\s*\d+\s*XP$/).first()).toBeVisible();
  await expect(page.getByText(/🔥 1 j/)).toBeVisible();
  await expect(page.getByText(/^Plus que \d+ XP avant /)).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Progression du niveau" })).toBeVisible();

  // Next: the other subject that needs work, not the one just done.
  const next = page.getByRole("region", { name: "Ensuite" });
  await expect(next).toContainText("Physique · 25 min");
  await expect(next).toContainText("convention Revio");
  await expect(next.getByRole("link", { name: "Arrêter pour ce soir" })).toHaveAttribute("href", "/accueil");
  await next.getByRole("button", { name: "Lancer Physique · 25 min" }).click();
  await expect(page).toHaveURL(/\/focus$/);
  await expect(page.locator('[aria-label="Séance en cours"]')).toContainText("Physique");
});

test("a friend revising at the same time shows as « … révise avec toi 👊 »", async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  await newAccount(a, "sida");
  const bName = await newAccount(b, "sidb");
  await befriend(a, b, bName);

  await b.goto("/focus");
  await b.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(b.getByRole("dialog", { name: "Séance en plein écran" })).toBeVisible();

  await a.goto("/focus");
  await a.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  const dialog = a.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/révise avec toi 👊$/)).toBeVisible();
});
