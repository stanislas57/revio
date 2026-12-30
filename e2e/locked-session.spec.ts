import { expect, test, type Page } from "@playwright/test";
import { finishSession } from "./support/focus";
import { newAccount } from "./support/new-account";
import { befriend } from "./support/social";

// A session with the phone locked (D-140): the time keeps running on the server's clock, friends still see a planned
// session until its end, and the end is signalled (a notification when Revio is in the background).
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

async function advanceClock(minutes: number, username: string, lockedPhone = false) {
  const res = await fetch(`${FAKE_URL}/__test/advance-clock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ minutes, username, lockedPhone }),
  });
  expect(res.ok, "the fake server must be started with --test-clock").toBe(true);
}

/** Starts the preselected planned session (45 min, D-63). */
async function startPlanned(page: Page) {
  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(page.getByRole("dialog", { name: "Séance en plein écran" })).toBeVisible();
}

test("a friend's planned session stays « en révision » with the phone locked, until its planned end", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const open = async () => (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const a = await open();
  const b = await open();
  const alice = await newAccount(a, "lka");
  const bob = await newAccount(b, "lkb");
  await befriend(a, b, bob);
  await startPlanned(a);

  // The phone locks: no more heartbeat for 10 minutes.
  await a.context().close();
  await advanceClock(10, alice, true);
  await b.goto("/social");
  const live = b.getByRole("region", { name: "En révision maintenant" });
  await expect(live).toContainText("1 ami révise en ce moment");
  // Joining needs the session on screen: it is not offered to a locked phone.
  await expect(live.getByRole("button")).toHaveCount(0);

  // 50 minutes in, past the planned 45 and the grace: no longer shown.
  await advanceClock(40, alice, true);
  await b.reload();
  await expect(b.getByRole("region", { name: "En révision maintenant" })).toHaveCount(0);
});

test("back after the planned end: « Temps atteint », « Terminer » credits the session, and a background end notifies", async ({
  page,
}) => {
  // Revio in the background with notifications already allowed: the end shows one notification (recorded here).
  await page.addInitScript(() => {
    const shown: { title: string; body?: string; tag?: string }[] = [];
    (window as unknown as { __shown: typeof shown }).__shown = shown;
    Object.defineProperty(window, "Notification", { value: { permission: "granted" }, configurable: true });
    Object.defineProperty(document, "visibilityState", { get: () => "hidden", configurable: true });
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        getRegistration: async () => ({
          showNotification: async (title: string, options: { body?: string; tag?: string }) => {
            shown.push({ title, body: options.body, tag: options.tag });
          },
        }),
      },
    });
  });
  const username = await newAccount(page, "lkc");
  await startPlanned(page);
  await advanceClock(46, username, true);
  await page.reload();

  const dialog = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(dialog).toContainText("Temps atteint : termine pour planter ton arbre");
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __shown: { title: string }[] }).__shown))
    .toEqual([expect.objectContaining({ title: "C'est l'heure !" })]);

  await finishSession(dialog);
  await expect(page).toHaveURL(/\/focus\/seance\//);
});
