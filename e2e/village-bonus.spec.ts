import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { chooseFreeTimer } from "./support/focus";

// The village bonus (D-67): each building adds a percentage to the duration XP of a FINISHED session, up to +25 %.
// Connected scenario: docs/E2E.md. (All four buildings cost 890 XP and the day is capped at 350: the cumulated and
// capped bonus is covered by the SQL tests and by the unit tests, not here.)
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

async function advance(username: string, minutes: number) {
  const res = await fetch(`${FAKE_URL}/__test/advance-clock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ minutes, username }),
  });
  expect(res.ok).toBe(true);
}

const fullscreen = (page: Page) => page.getByRole("dialog", { name: "Séance en plein écran" });
const balance = (page: Page) => page.getByRole("region", { name: "XP à dépenser" }).locator("p").first();

/** A planned 45 min session run to its end (the screen is reloaded, as after 45 real minutes): 95 XP. */
async function firstSession(page: Page, username: string) {
  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(fullscreen(page)).toBeVisible();
  await advance(username, 45);
  await page.reload();
  await fullscreen(page).getByRole("button", { name: "Terminer" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
}

async function buyCabin(page: Page) {
  await page.goto("/profil/village");
  await page.getByRole("button", { name: /Construire : Cabane/ }).click();
  await expect(page.getByRole("status")).toContainText("Bravo");
}

test("no building: the summary shows no village bonus, the XP is unchanged", async ({ page }) => {
  const me = await newAccount(page, "vb0");
  await firstSession(page, me);
  await expect(page.getByText("+95 XP").first()).toBeVisible();
  await expect(page.getByText(/grâce à ton village/)).toHaveCount(0);
  await expect(page.getByText(/Bonus de ton village/)).toHaveCount(0);
});

test("with the cabin, a finished session pays +3 %, shown in the summary, counted once", async ({ page }) => {
  const me = await newAccount(page, "vb1");
  await firstSession(page, me);
  await buyCabin(page);
  await expect(balance(page)).toHaveText("5");

  // A free 45 min session: 45 XP of duration, the daily goal was already paid: +45, and 3 % of 45 = 1.35 → +1.
  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(fullscreen(page)).toBeVisible();
  await advance(me, 45);
  await page.reload();
  await fullscreen(page).getByRole("button", { name: "Terminer" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
  await expect(page.getByText("+46 XP").first()).toBeVisible();
  await expect(page.getByText("dont +1 XP grâce à ton village")).toBeVisible();
  await expect(page.getByText("Bonus de ton village (+3 %) : +1 XP")).toBeVisible();

  // Finishing twice (a reload of the summary) pays the bonus once: the balance is 5 + 46.
  await page.reload();
  await expect(page.getByText("+46 XP").first()).toBeVisible();
  await page.goto("/profil/village");
  await expect(balance(page)).toHaveText("51");
});

test("during the session, « XP en jeu » includes the bonus and says so", async ({ page }) => {
  const me = await newAccount(page, "vb2");
  await firstSession(page, me);
  await buyCabin(page);

  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(fullscreen(page)).toBeVisible();
  await advance(me, 30);
  await page.reload();
  // 30 XP of duration + 3 % (0.9 → 1) = 31.
  await expect(fullscreen(page).getByText("dont +1 grâce à ton village")).toBeVisible();
  await expect(fullscreen(page).getByRole("status").filter({ hasText: "31 XP" })).toBeAttached();
  await page.getByRole("button", { name: "Quitter le plein écran (Échap)" }).click();
  await expect(
    page.getByLabel("Séance en cours").getByText(/XP en jeu : \+31 \(dont \+1 grâce à ton village\)/),
  ).toBeVisible();
});

test("an abandoned session earns no bonus and takes nothing", async ({ page }) => {
  const me = await newAccount(page, "vb3");
  await firstSession(page, me);
  await buyCabin(page);
  await expect(balance(page)).toHaveText("5");

  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(fullscreen(page)).toBeVisible();
  await advance(me, 20);
  await page.reload();
  await fullscreen(page).getByRole("button", { name: "Arrêter" }).click();
  await fullscreen(page).getByRole("button", { name: "Abandonner" }).click();
  await expect(page.getByRole("button", { name: /^Lancer/ })).toBeVisible();
  await page.goto("/profil/village");
  await expect(balance(page)).toHaveText("5");
});

test("the village page says what each building pays and the total", async ({ page }) => {
  const me = await newAccount(page, "vb4");
  await page.goto("/profil/village");
  await expect(page.getByText(/jusqu'à \+25 %/)).toBeVisible();
  for (const text of [
    "+3 % d'XP à chaque séance",
    "+5 % d'XP à chaque séance",
    "+7 % d'XP à chaque séance",
    "+10 % d'XP à chaque séance",
  ]) {
    await expect(page.getByText(text)).toBeVisible();
  }
  await firstSession(page, me);
  await buyCabin(page);
  await expect(
    page.getByText("Ton village te rapporte +3 % d'XP à chaque séance terminée (maximum 25 %)."),
  ).toBeVisible();
});
