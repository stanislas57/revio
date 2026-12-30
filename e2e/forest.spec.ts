import { expect, test, type Page } from "@playwright/test";
import { chooseFreeTimer } from "./support/focus";
import { newAccount } from "./support/new-account";

// « Ma forêt » (D-70): every finished session plants a tree. Connected scenario: docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

async function advance(page: Page, username: string, minutes: number) {
  const shift = await fetch(`${FAKE_URL}/__test/advance-clock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ minutes, username }),
  });
  expect(shift.ok).toBe(true);
  // The fake clock moved the session on the server only: reload, as the screen would after real minutes.
  await page.reload();
}

const noSideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("a finished session plants a tree that shows in the forest", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const me = await newAccount(page, "fo1");
  await page.goto("/profil/foret");
  await expect(page.getByText("Ta clairière attend son premier arbre", { exact: false })).toBeVisible();

  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: "Lancer le chrono libre" }).click();
  const full = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(full.getByRole("img", { name: "Ton arbre : graine en terre" })).toBeVisible();
  await advance(page, me, 30);
  await expect(full.getByRole("img", { name: "Ton arbre : arbuste" })).toBeVisible();
  await expect(full.getByText("Arbre dans 15 min")).toBeVisible();
  await full.getByRole("button", { name: "Terminer" }).click();

  await expect(page).toHaveURL(/\/focus\/seance\//);
  const planted = page.getByRole("region", { name: "Ton arbre" });
  await expect(planted).toContainText("Un arbre de plus dans ta forêt");
  await planted.getByRole("link", { name: "Voir ma forêt" }).click();
  await expect(page.getByRole("heading", { name: "Forêt", level: 1 })).toBeVisible();
  const scene = page.getByTestId("forest-scene");
  await expect(scene.locator("[data-tree='tree']")).toHaveCount(1);
  await expect(scene).toHaveAttribute(
    "aria-label",
    /^Ta forêt : 1 arbre \(1 (chêne|peuplier|sapin|bouleau|pin parasol)\)$/,
  );
  // The trees sway for ever: a still forest for the click, as for people who ask for less motion.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await scene.locator("[data-tree]").click();
  await expect(page.getByRole("status").filter({ hasText: "30 min" })).toBeVisible();
  await page.getByText("Voir la liste de mes arbres").click();
  await page.locator("main details details summary").first().click();
  await expect(page.locator("main details details[open]")).toContainText("30 min");
  expect(await noSideScroll(page)).toBe(0);
});

test("a planned session stopped early plants nothing", async ({ page }) => {
  const me = await newAccount(page, "fo2");
  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(page.getByRole("dialog", { name: "Séance en plein écran" })).toBeVisible();
  await advance(page, me, 30);
  const full = page.getByRole("dialog", { name: "Séance en plein écran" });
  await full.getByRole("button", { name: "Arrêter" }).click();
  await expect(full.getByRole("alertdialog")).toContainText("Ton arbre en cours va mourir");
  await full.getByRole("button", { name: "Abandonner" }).click();
  await expect(page.getByRole("button", { name: /^Lancer (?!ma soirée)/ })).toBeVisible();
  await page.goto("/profil/foret");
  await expect(page.getByText("Ta clairière attend son premier arbre", { exact: false })).toBeVisible();
});

test("the profile shows the forest, and the old village address leads to it", async ({ page }) => {
  await newAccount(page, "fo3");
  await page.goto("/profil");
  const card = page.getByRole("region", { name: "Ma forêt" });
  await expect(card).toContainText("Révise 10 minutes pour planter ton premier arbre.");
  await page.getByRole("link", { name: "Voir ma forêt" }).click();
  await expect(page).toHaveURL(/\/profil\/foret$/);
  await expect(page.getByRole("button", { name: /^Planter :/ })).toHaveCount(0);
  await page.goto("/profil/village");
  await expect(page).toHaveURL(/\/profil\/foret$/);
});

test("Forêt with no tree: one button plants the first tree in a 10-minute session (D-134)", async ({
  page,
}) => {
  await newAccount(page, "fo4");
  await page.goto("/profil/foret");
  const card = page.getByRole("region", { name: "Ma forêt" });
  await expect(card).toContainText("0arbres");
  await expect(card).toContainText("0 jsérie");
  await page.getByRole("button", { name: "Planter mon premier arbre · 10 min" }).click();
  await expect(page).toHaveURL(/\/focus$/);
  await expect(page.getByText(/10:00|09:5\d/).first()).toBeVisible();
});
