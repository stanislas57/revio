import { expect, type Page } from "@playwright/test";
import { chooseFreeTimer } from "./focus";

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

export async function advance(username: string, minutes: number) {
  const res = await fetch(`${FAKE_URL}/__test/advance-clock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ minutes, username }),
  });
  expect(res.ok).toBe(true);
}

export const fullscreen = (page: Page) => page.getByRole("dialog", { name: "Séance en plein écran" });
export const balance = (page: Page) =>
  page.getByRole("region", { name: "XP à dépenser" }).locator("p").first();

/** A planned 45 min session run to its end (the screen is reloaded, as after 45 real minutes): 95 XP with the goal. */
export async function plannedSession(page: Page, username: string) {
  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(fullscreen(page)).toBeVisible();
  await advance(username, 45);
  await page.reload();
  await fullscreen(page).getByRole("button", { name: "Terminer" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
}

/** A free session of `minutes` minutes, finished: the XP of its duration (the daily goal is paid once a day). */
export async function freeSession(page: Page, username: string, minutes: number) {
  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(fullscreen(page)).toBeVisible();
  await advance(username, minutes);
  await page.reload();
  await fullscreen(page).getByRole("button", { name: "Terminer" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
}

export async function plant(page: Page, name: string) {
  await page.getByRole("button", { name: new RegExp(`^Planter : ${name}`) }).click();
  await expect(page.getByRole("status").filter({ hasText: "Bravo" })).toContainText(name);
}
