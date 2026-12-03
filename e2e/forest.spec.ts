import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { balance, fullscreen, plannedSession, plant } from "./support/forest";

// « Ma forêt » (D-69): the XP earned is spent on trees; the level never drops. Connected scenario: docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("a new forest is empty, kind about it, and nothing can be planted yet", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await newAccount(page, "fr0");
  await page.goto("/profil/foret");
  await expect(page.getByRole("heading", { name: "Ma forêt", level: 1 })).toBeVisible();
  await expect(balance(page)).toHaveText("0");
  await expect(page.getByText("Ta forêt attend son premier arbre")).toBeVisible();
  await expect(page.getByRole("link", { name: "Lance une séance", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Planter/ })).toHaveCount(8);
  for (const b of await page.getByRole("button", { name: /^Planter/ }).all()) await expect(b).toBeDisabled();
  await expect(page.getByText("Il te manque 40 XP.", { exact: true })).toBeVisible();
  await expect(page.getByText("0 arbre sur 25")).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Ta forêt : une clairière vide, prête pour ton premier arbre." }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("earn XP, plant an oak: the balance drops, the count goes up, the level does not move", async ({
  page,
}) => {
  const me = await newAccount(page, "fr1");
  await plannedSession(page, me);
  await page.goto("/profil/foret");
  await expect(balance(page)).toHaveText("95");
  await expect(page.getByText("Ta forêt attend son premier arbre")).toHaveCount(0);

  // 95 XP: the cheap trees are within reach, the dear ones are not.
  await expect(page.getByRole("button", { name: /Planter : Chêne/ })).toBeEnabled();
  await expect(page.getByRole("button", { name: /Planter : Érable/ })).toBeDisabled();
  await expect(page.getByText("Il te manque 25 XP.")).toBeVisible();

  await plant(page, "Chêne");
  await expect(balance(page)).toHaveText("5");
  await expect(page.getByText("1 arbre sur 25")).toBeVisible();
  await expect(page.getByText("1 planté")).toBeVisible();
  await expect(page.getByRole("img", { name: "Ta forêt : 1 arbre (1 chêne)." })).toBeVisible();
  await expect(page.getByRole("button", { name: /Planter : Chêne/ })).toBeDisabled();

  // The XP earned is untouched: still 95 on the profile, the level did not move.
  await page.goto("/profil");
  await expect(page.getByText("Niveau 1")).toBeVisible();
  await expect(page.getByText("95 XP").first()).toBeVisible();
  await page.goto("/profil/foret");
  await expect(page.getByText("1 arbre sur 25")).toBeVisible();
});

test("the same species can be planted again and again", async ({ page }) => {
  const me = await newAccount(page, "fr2");
  await plannedSession(page, me);
  await page.goto("/profil/foret");
  await plant(page, "Sapin");
  await plant(page, "Sapin");
  await expect(balance(page)).toHaveText("15");
  await expect(page.getByText("2 plantés")).toBeVisible();
  await expect(page.getByText("2 arbres sur 25")).toBeVisible();
  await expect(page.getByRole("img", { name: "Ta forêt : 2 arbres (2 sapins)." })).toBeVisible();
});

test("a double click pays once", async ({ page }) => {
  const me = await newAccount(page, "fr3");
  await plannedSession(page, me);
  await page.goto("/profil/foret");
  await page.getByRole("button", { name: /Planter : Sapin/ }).dblclick();
  await expect(page.getByText("1 arbre sur 25")).toBeVisible();
  await expect(balance(page)).toHaveText("55");
  await page.reload();
  await expect(balance(page)).toHaveText("55");
  await expect(page.getByText("1 arbre sur 25")).toBeVisible();
});

test("abandoning a session takes nothing from the balance or the forest", async ({ page }) => {
  const me = await newAccount(page, "fr4");
  await plannedSession(page, me);
  await page.goto("/profil/foret");
  await plant(page, "Chêne");
  await expect(balance(page)).toHaveText("5");

  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(fullscreen(page)).toBeVisible();
  // A planned session stopped now earns nothing: « Arrêter » asks first, then abandons.
  await fullscreen(page).getByRole("button", { name: "Arrêter" }).click();
  await fullscreen(page).getByRole("button", { name: "Abandonner" }).click();
  await expect(page.getByRole("button", { name: /^Lancer/ })).toBeVisible();

  await page.goto("/profil/foret");
  await expect(balance(page)).toHaveText("5");
  await expect(page.getByText("1 arbre sur 25")).toBeVisible();
});

test("the forest is private: another account sees its own, empty forest", async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  const alice = await newAccount(a, "fr5a");
  await newAccount(b, "fr5b");
  await plannedSession(a, alice);
  await a.goto("/profil/foret");
  await plant(a, "Chêne");
  await expect(balance(a)).toHaveText("5");

  await b.goto("/profil/foret");
  await expect(balance(b)).toHaveText("0");
  await expect(b.getByText("0 arbre sur 25")).toBeVisible();
});

test("the profile has a « Ma forêt » section with the progression, and the old address still works", async ({
  page,
}) => {
  const me = await newAccount(page, "fr6");
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/profil");
  const card = page.getByRole("region", { name: "Ma forêt" });
  await expect(card).toBeVisible();
  await expect(card.getByText("0 arbre sur 25")).toBeVisible();
  await expect(card.getByText("Il te manque 40 XP pour planter un sapin.")).toBeVisible();
  await expect(card.getByRole("progressbar", { name: "Progression de ta forêt" })).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);

  await page.getByRole("link", { name: "Voir ma forêt" }).click();
  await expect(page).toHaveURL(/\/profil\/foret$/);
  await page.goto("/profil/village");
  await expect(page).toHaveURL(/\/profil\/foret$/);

  await plannedSession(page, me);
  await page.goto("/profil");
  await expect(
    page.getByRole("region", { name: "Ma forêt" }).getByText("Tu as de quoi planter un arbre. Choisis-le !"),
  ).toBeVisible();
});

test("the trees sway slowly, and stand still with reduced motion", async ({ page }) => {
  const me = await newAccount(page, "fr7");
  await plannedSession(page, me);
  await page.goto("/profil/foret");
  await plant(page, "Chêne");
  const tree = page.locator("svg .fs-sway").first();
  const name = () => tree.evaluate((el) => getComputedStyle(el).animationName);
  expect(await name()).toBe("fs-sway");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await name()).toBe("none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await name()).toBe("fs-sway");
  await page.evaluate(() => document.documentElement.setAttribute("data-motion", "reduce"));
  expect(await name()).toBe("none");
});
