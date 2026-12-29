import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { chooseFreeTimer } from "./support/focus";

// « Focus engagé » (D-68): in the app only. The screen is kept on, a kind message says when the person was away, and a
// guide explains « Ne pas déranger » (a site cannot block other apps). Connected scenario: docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const fullscreen = (page: Page) => page.getByRole("dialog", { name: "Séance en plein écran" });

/** A fake Screen Wake Lock that counts what the app asks and releases. */
async function stubWakeLock(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __wl: { requests: number; releases: number } };
    w.__wl = { requests: 0, releases: 0 };
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        request: async () => {
          w.__wl.requests++;
          return { release: async () => void w.__wl.releases++, addEventListener: () => {} };
        },
      },
    });
  });
}

/** Hides or shows the tab, as a phone does when the person leaves the app. */
async function setHidden(page: Page, hidden: boolean) {
  await page.evaluate((h) => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => (h ? "hidden" : "visible"),
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
}

test("the guide explains how to not be disturbed, and says what a site cannot do", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await newAccount(page, "eng0");
  await page.goto("/focus");
  // The guide is offered during the session (the start options keep only « Avec un ami »).
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: "Lancer le chrono libre" }).click();
  await page
    .getByRole("dialog", { name: "Séance en plein écran" })
    .getByRole("link", { name: /prépare ton téléphone/ })
    .click();
  await expect(page).toHaveURL(/\/focus\/concentration$/);
  await expect(page.getByRole("heading", { name: "Ne pas être dérangé·e", level: 1 })).toBeVisible();
  await expect(page.getByText(/un site ne peut pas bloquer tes autres applis/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "iPhone" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Android" })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
  await page.getByRole("link", { name: "Retour à Réviser" }).click();
  await expect(page).toHaveURL(/\/focus$/);
});

test("the screen is kept on during the session, and released when it ends", async ({ page }) => {
  await stubWakeLock(page);
  await newAccount(page, "eng1");
  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(fullscreen(page)).toBeVisible();
  await expect(fullscreen(page).getByText("Écran maintenu allumé pendant la séance.")).toBeVisible();
  expect(
    await page.evaluate(() => (window as unknown as { __wl: { requests: number } }).__wl.requests),
  ).toBeGreaterThanOrEqual(1);

  await fullscreen(page).getByRole("button", { name: "Terminer" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __wl: { releases: number } }).__wl.releases))
    .toBeGreaterThanOrEqual(1);
});

test("a short glance away says nothing; a longer absence gets a kind message, without any penalty", async ({
  page,
}) => {
  await newAccount(page, "eng2");
  await page.goto("/focus");
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(fullscreen(page)).toBeVisible();

  // A glance (under 5 s): nothing.
  await setHidden(page, true);
  await page.waitForTimeout(500);
  await setHidden(page, false);
  await expect(fullscreen(page).getByText(/Tu as quitté Revio/)).toHaveCount(0);

  // A real absence: the message says how long, the session goes on.
  await setHidden(page, true);
  await page.waitForTimeout(5500);
  await setHidden(page, false);
  const notice = fullscreen(page).getByRole("status").filter({ hasText: "Tu as quitté Revio" });
  await expect(notice).toContainText(/pendant \d+ s\. Reviens vite, ta séance continue !/);
  await expect(notice).not.toContainText(/XP/);
  await expect(fullscreen(page).getByRole("timer")).toBeVisible();

  await notice.getByRole("button", { name: "C'est noté" }).click();
  await expect(fullscreen(page).getByText(/Tu as quitté Revio/)).toHaveCount(0);
  await expect(fullscreen(page).getByRole("button", { name: "Terminer" })).toBeVisible();
});
