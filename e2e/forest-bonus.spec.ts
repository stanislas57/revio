import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { advance, balance, freeSession, fullscreen, plannedSession, plant } from "./support/forest";
import { chooseFreeTimer } from "./support/focus";

// The forest bonus (D-69): +1 % of the duration XP of a FINISHED session per 100 XP planted, up to +25 %. Connected scenario:
// docs/E2E.md. (A day is capped at 300 XP of duration: the 25 % cap and the cumulation of larger forests are covered by the
// SQL tests and the unit tests, not here.)
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("no tree: the summary shows no forest bonus, the XP is unchanged", async ({ page }) => {
  const me = await newAccount(page, "fb0");
  await plannedSession(page, me);
  await expect(page.getByText("+95 XP").first()).toBeVisible();
  await expect(page.getByText(/grâce à ta forêt/)).toHaveCount(0);
  await expect(page.getByText(/Bonus de ta forêt/)).toHaveCount(0);
});

test("100 XP planted pay +1 %: shown during the session and in the summary, counted once", async ({
  page,
}) => {
  const me = await newAccount(page, "fb1");
  await plannedSession(page, me); // 95 XP
  await freeSession(page, me, 20); // +20 XP: 115 in all
  await page.goto("/profil/foret");
  await plant(page, "Bouleau"); // 60
  await plant(page, "Sapin"); // 40: 100 XP planted
  await expect(balance(page)).toHaveText("15");
  await expect(
    page.getByText("Ta forêt te rapporte +1 % d'XP à chaque séance terminée (maximum 25 %)."),
  ).toBeVisible();

  // A free 60 min session: 60 XP of duration, 1 % of 60 = 0.6 → +1.
  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(fullscreen(page)).toBeVisible();
  await advance(me, 60);
  await page.reload();
  await expect(fullscreen(page).getByText("dont +1 grâce à ta forêt")).toBeVisible();
  await fullscreen(page).getByRole("button", { name: "Terminer" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
  await expect(page.getByText("+61 XP").first()).toBeVisible();
  await expect(page.getByText("dont +1 XP grâce à ta forêt")).toBeVisible();
  await expect(page.getByText("Bonus de ta forêt (+1 %) : +1 XP")).toBeVisible();

  // Finishing twice (a reload of the summary) pays the bonus once: the balance is 15 + 61.
  await page.reload();
  await expect(page.getByText("+61 XP").first()).toBeVisible();
  await page.goto("/profil/foret");
  await expect(balance(page)).toHaveText("76");
});

test("an abandoned session earns no bonus and takes nothing", async ({ page }) => {
  const me = await newAccount(page, "fb2");
  await plannedSession(page, me);
  await page.goto("/profil/foret");
  await plant(page, "Sapin");
  await expect(balance(page)).toHaveText("55");

  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(fullscreen(page)).toBeVisible();
  await advance(me, 20);
  await page.reload();
  await fullscreen(page).getByRole("button", { name: "Arrêter" }).click();
  await fullscreen(page).getByRole("button", { name: "Abandonner" }).click();
  await expect(page.getByRole("button", { name: /^Lancer/ })).toBeVisible();
  await page.goto("/profil/foret");
  await expect(balance(page)).toHaveText("55");
});

test("the forest page explains the bonus before anything is planted", async ({ page }) => {
  await newAccount(page, "fb3");
  await page.goto("/profil/foret");
  await expect(
    page.getByText("chaque tranche de 100 XP plantés ajoute +1 % d'XP à tes séances", { exact: false }),
  ).toBeVisible();
});
