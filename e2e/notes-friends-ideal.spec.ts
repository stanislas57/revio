import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";
import { befriend, publishSession } from "./support/social";

// « Revio idéal » Notes and Amis (D-129). Connected scenario: docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

async function grade(page: Page, subject: string, value: string) {
  const card = await openSubject(page, subject);
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill(value);
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText(`${value}/20`)).toBeVisible();
}

test("each subject tile says urgent, bientôt or ok", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "nstat");
  await addSubject(page, "Maths", "4");
  await addSubject(page, "Anglais", "2");
  await addSubject(page, "Histoire", "2");
  await grade(page, "Maths", "6");
  await grade(page, "Anglais", "16");
  await page.goto("/notes");
  const tiles = page.getByRole("list", { name: "Mes matières" }).getByRole("listitem");
  await expect(tiles.filter({ hasText: "Maths" })).toContainText("🔥 urgent");
  await expect(tiles.filter({ hasText: "Anglais" })).toContainText("✓ ok");
  await page.getByText(/^Toutes mes matières/).click();
  const lines = page.getByRole("list", { name: "Toutes mes matières" }).getByRole("listitem");
  // No grade yet: « bientôt ».
  await expect(lines.filter({ hasText: "Histoire" })).toContainText("bientôt");
  await expect(
    page.getByText("Convention Revio, pas la règle officielle de ton établissement."),
  ).toBeVisible();
});

test("Amis ranks the week by time revised, never by grades", async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  const aName = await newAccount(a, "trka");
  const bName = await newAccount(b, "trkb");
  await befriend(a, b, bName);
  await publishSession(b, bName);

  await a.goto("/social");
  const card = a.getByRole("region", { name: "Classement de la semaine" });
  await expect(card).toBeVisible();
  const rows = card.getByRole("list", { name: "Classement au temps révisé" }).getByRole("listitem");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toHaveAccessibleName(/^1, .+, 30 min$/);
  await expect(rows.nth(1)).toHaveAccessibleName("2, toi, 0 min");
  await expect(card).toContainText("Jamais les notes.");
  await expect(card).not.toContainText("/20");

  // A's own session moves A up.
  await publishSession(a, aName);
  await a.goto("/social");
  await expect(rows.first()).toHaveAccessibleName(/^1, /);
  await expect(card.getByRole("listitem", { name: /toi, 30 min$/ })).toBeVisible();
});
