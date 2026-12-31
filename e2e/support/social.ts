import { expect, type Page } from "@playwright/test";
import { chooseFreeTimer, finishSession } from "./focus";

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

/** `a` asks `b` (whose username is given), `b` accepts. */
export async function befriend(a: Page, b: Page, bUsername: string): Promise<void> {
  await a.goto("/social");
  await a.getByLabel("Pseudo de ton ami").fill(bUsername);
  await a.getByRole("button", { name: "Rechercher" }).click();
  await a.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(a.getByRole("button", { name: "Ajouter", exact: true })).toHaveCount(0);
  await b.goto("/social");
  await b.getByRole("button", { name: "Accepter" }).click();
  await expect(b.getByText("Vous êtes amis !")).toBeVisible();
}

/** Moves the start of this user's running session into the past (fake server only). */
export async function advanceClock(username: string, minutes: number): Promise<void> {
  const res = await fetch(`${FAKE_URL}/__test/advance-clock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ minutes, username }),
  });
  expect(res.ok).toBe(true);
}

/** A finished 30-minute shared session: it appears in the feed of the user's friends. */
export async function publishSession(page: Page, username: string): Promise<void> {
  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(page.getByLabel("Séance en cours")).toBeVisible();
  await advanceClock(username, 30);
  await finishSession(page);
  await expect(page).toHaveURL(/\/focus\/seance\//);
}

/** « Ton binôme » is a pill next to the tabs (D-146): tap it, the card opens in a sheet. Returns the card. */
export async function openBuddy(page: Page) {
  const card = page.getByRole("dialog").getByRole("region", { name: "Ton binôme" });
  if (!(await card.isVisible())) await page.getByRole("button", { name: /^Ton binôme/ }).click();
  await expect(card).toBeVisible();
  return card;
}
