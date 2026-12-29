import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { chooseFreeTimer } from "./support/focus";

// What is at stake when a session is stopped (D-66): a planned session earns XP only if it goes to its end; stopped
// earlier it is abandoned, and nothing already earned is ever taken. Connected scenario: docs/E2E.md.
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

/** Earns 95 XP with a planned 45 min session run to its end (the screen is reloaded, as after 45 real minutes). */
async function earn(page: Page, username: string) {
  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(page.getByRole("dialog", { name: "Séance en plein écran" })).toBeVisible();
  await advance(username, 45);
  await page.reload();
  await page
    .getByRole("dialog", { name: "Séance en plein écran" })
    .getByRole("button", { name: "Terminer" })
    .click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
}

const xpOnProfile = async (page: Page) => {
  await page.goto("/profil");
  await expect(page.getByText("95 XP").first()).toBeVisible();
};

test("a planned session says what is at stake, asks before stopping, and stopping takes nothing earned", async ({
  page,
}) => {
  const me = await newAccount(page, "stk1");
  await earn(page, me);
  await xpOnProfile(page);

  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  const dialog = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/XP en jeu/)).toBeVisible();
  // Early: the button is « Arrêter », not « Terminer ».
  await expect(dialog.getByRole("button", { name: "Terminer" })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Arrêter" }).click();

  // The question, with the safe choice first and focused.
  const ask = dialog.getByRole("alertdialog");
  await expect(ask).toContainText(
    "Ton arbre en cours va mourir et tu perds l'XP de cette séance. Ta forêt reste.",
  );
  await expect(ask.getByRole("button", { name: "Continuer" })).toBeFocused();
  const names = await ask.getByRole("button").allInnerTexts();
  expect(names).toEqual(["Continuer", "Abandonner"]);

  // Continue: the session is still running.
  await ask.getByRole("button", { name: "Continuer" }).click();
  await expect(ask).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Arrêter" })).toBeVisible();

  // Escape closes the question first, then the full screen.
  await dialog.getByRole("button", { name: "Arrêter" }).click();
  await page.keyboard.press("Escape");
  await expect(dialog.getByRole("alertdialog")).toHaveCount(0);
  await expect(dialog).toBeVisible();

  // Abandon: back to the start screen, no summary, nothing taken.
  await dialog.getByRole("button", { name: "Arrêter" }).click();
  await dialog.getByRole("button", { name: "Abandonner" }).click();
  await expect(page.getByRole("button", { name: /^Lancer (?!ma soirée)/ })).toBeVisible();
  await expect(page).toHaveURL(/\/focus$/);
  await xpOnProfile(page);
});

test("a planned session that reaches its end is finished and earns its XP", async ({ page }) => {
  const me = await newAccount(page, "stk2");
  await earn(page, me);
  await expect(page.getByText("+95 XP").first()).toBeVisible();
});

test("a free session is not planned: « Terminer » credits what was done", async ({ page }) => {
  const me = await newAccount(page, "stk3");
  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  const dialog = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(dialog.getByRole("button", { name: "Terminer" })).toBeVisible();
  await expect(dialog.getByText(/XP en jeu/)).toHaveCount(0);
  await advance(me, 10);
  await page.reload();
  await page
    .getByRole("dialog", { name: "Séance en plein écran" })
    .getByRole("button", { name: "Terminer" })
    .click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
  await expect(page.getByText("+10 XP").first()).toBeVisible();
});

test("in the normal panel too: « Arrêter » asks, and « Abandonner » is offered once the time is up", async ({
  page,
}) => {
  const me = await newAccount(page, "stk4");
  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await page.getByRole("button", { name: "Quitter le plein écran (Échap)" }).click();
  const panel = page.getByLabel("Séance en cours");
  await expect(panel.getByText(/XP en jeu/)).toBeVisible();
  await expect(panel.getByRole("button", { name: "Abandonner" })).toHaveCount(0);
  await panel.getByRole("button", { name: "Arrêter" }).click();
  await expect(panel.getByRole("alertdialog")).toContainText(
    "Ton arbre en cours va mourir et tu perds l'XP de cette séance. Ta forêt reste.",
  );
  await panel.getByRole("button", { name: "Continuer" }).click();
  await expect(panel.getByRole("alertdialog")).toHaveCount(0);

  // The planned time is reached: « Terminer » is back, and « Abandonner » stays available.
  await advance(me, 45);
  await page.reload();
  await page.getByRole("button", { name: "Quitter le plein écran (Échap)" }).click();
  await expect(page.getByLabel("Séance en cours").getByRole("button", { name: "Terminer" })).toBeVisible();
  await expect(page.getByLabel("Séance en cours").getByRole("button", { name: "Abandonner" })).toBeVisible();
});
