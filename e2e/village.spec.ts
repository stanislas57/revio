import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";

// « Mon village » (D-65): the XP earned is spent on buildings; the level never drops. Connected scenario: docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

/** Earns 95 XP: a 45 min session (the planned duration by default) with the daily goal reached, finished for real. */
async function earnXp(page: Page, username: string) {
  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(page.getByLabel("Séance en cours")).toBeVisible();
  const shift = await fetch(`${FAKE_URL}/__test/advance-clock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ minutes: 45, username }),
  });
  expect(shift.ok).toBe(true);
  // The fake clock moved the session on the server only: reload, as the screen would after 45 real minutes.
  await page.reload();
  await page.getByRole("button", { name: "Terminer" }).first().click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
}

const balance = (page: Page) => page.getByRole("region", { name: "XP à dépenser" }).locator("p").first();

test("a new village is empty, kind about it, and nothing can be bought yet", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await newAccount(page, "vl0");
  await page.goto("/profil/village");
  await expect(page.getByRole("heading", { name: "Mon village", level: 1 })).toBeVisible();
  await expect(balance(page)).toHaveText("0");
  await expect(page.getByText("Ton village attend sa première séance")).toBeVisible();
  await expect(page.getByRole("link", { name: "Lance une séance", exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: /terrain vide/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Construire/ })).toHaveCount(4);
  for (const b of await page.getByRole("button", { name: /^Construire/ }).all())
    await expect(b).toBeDisabled();
  await expect(page.getByText("Il te manque 90 XP.", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("earn XP, build the cabin: the balance drops, the village shows it, the level does not", async ({
  page,
}) => {
  const me = await newAccount(page, "vl1");
  await earnXp(page, me);
  await page.goto("/profil/village");
  await expect(balance(page)).toHaveText("95");
  await expect(page.getByText("Ton village attend sa première séance")).toHaveCount(0);

  // Only the cabin (90 XP) is within reach.
  await expect(page.getByRole("button", { name: /Construire : Cabane/ })).toBeEnabled();
  await expect(page.getByRole("button", { name: /Construire : Atelier/ })).toBeDisabled();
  await expect(page.getByText("Il te manque 55 XP.")).toBeVisible();

  await page.getByRole("button", { name: /Construire : Cabane/ }).click();
  await expect(page.getByRole("status")).toContainText("Bravo");
  await expect(balance(page)).toHaveText("5");
  await expect(page.getByRole("img", { name: /Ton village : Cabane/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Construire : Cabane/ })).toHaveCount(0);
  await expect(page.getByText("Construit")).toBeVisible();

  // The XP earned is untouched: still 95 on the profile, the level did not move.
  await page.goto("/profil");
  await expect(page.getByText("Niveau 1")).toBeVisible();
  await expect(page.getByText("95 XP").first()).toBeVisible();

  // It stays built after a reload.
  await page.goto("/profil/village");
  await expect(balance(page)).toHaveText("5");
  await expect(page.getByRole("img", { name: /Ton village : Cabane/ })).toBeVisible();
});

test("a double click pays once", async ({ page }) => {
  const me = await newAccount(page, "vl2");
  await earnXp(page, me);
  await page.goto("/profil/village");
  await page.getByRole("button", { name: /Construire : Cabane/ }).dblclick();
  await expect(balance(page)).toHaveText("5");
  await page.reload();
  await expect(balance(page)).toHaveText("5");
  await expect(page.getByRole("img", { name: /Ton village : Cabane\./ })).toBeVisible();
});

test("abandoning a session takes nothing from the balance or the village", async ({ page }) => {
  const me = await newAccount(page, "vl3");
  await earnXp(page, me);
  await page.goto("/profil/village");
  await page.getByRole("button", { name: /Construire : Cabane/ }).click();
  await expect(balance(page)).toHaveText("5");

  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(page.getByLabel("Séance en cours")).toBeVisible();
  // A planned session stopped now earns nothing: « Arrêter » asks first, then abandons.
  await page.getByRole("button", { name: "Arrêter" }).click();
  await page.getByRole("button", { name: "Abandonner" }).click();
  await expect(page.getByRole("button", { name: /^Lancer/ })).toBeVisible();

  await page.goto("/profil/village");
  await expect(balance(page)).toHaveText("5");
  await expect(page.getByRole("img", { name: /Ton village : Cabane\./ })).toBeVisible();
});

test("the village is private: another account sees its own, empty village", async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  const alice = await newAccount(a, "vl4a");
  await newAccount(b, "vl4b");
  await earnXp(a, alice);
  await a.goto("/profil/village");
  await a.getByRole("button", { name: /Construire : Cabane/ }).click();
  await expect(balance(a)).toHaveText("5");

  await b.goto("/profil/village");
  await expect(balance(b)).toHaveText("0");
  await expect(b.getByRole("img", { name: /terrain vide/ })).toBeVisible();
});

test("the village page is reached from the profile", async ({ page }) => {
  await newAccount(page, "vl5");
  await page.goto("/profil");
  await page
    .getByRole("navigation", { name: "Trophées et statistiques" })
    .getByRole("link", { name: /^Mon village/ })
    .click();
  await expect(page).toHaveURL(/\/profil\/village$/);
});

test("the island's water moves all the time, and stands still with reduced motion", async ({ page }) => {
  await newAccount(page, "vl6");
  await page.goto("/profil/village");
  const wave = page.locator("svg .vs-wave1").first();
  const name = () => wave.evaluate((el) => getComputedStyle(el).animationName);
  expect(await name()).toBe("vs-wave");
  // The system preference stops every animation of the island.
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await name()).toBe("none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await name()).toBe("vs-wave");
  // So does the setting « Réduire les animations ».
  await page.evaluate(() => document.documentElement.setAttribute("data-motion", "reduce"));
  expect(await name()).toBe("none");
});
