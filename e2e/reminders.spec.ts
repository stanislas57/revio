import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";

test.skip(!process.env.E2E_CONNECTED, "needs the connected setup (fake Supabase server)");

/** The browser's notification and push APIs, faked: the test never reaches a real push service. */
async function fakePush(page: Page, answer: "granted" | "denied") {
  await page.addInitScript((answer) => {
    let permission = "default";
    const Fake = function () {} as unknown as typeof Notification;
    Object.defineProperty(Fake, "permission", { get: () => permission });
    Object.defineProperty(Fake, "requestPermission", {
      value: async () => {
        permission = answer;
        return answer;
      },
    });
    Object.defineProperty(window, "Notification", { value: Fake, configurable: true });
    Object.defineProperty(window, "PushManager", { value: function () {}, configurable: true });
    const subscription = {
      toJSON: () => ({
        endpoint: "https://push.example.test/e2e-" + Math.random(),
        keys: { p256dh: "pk", auth: "au" },
      }),
    };
    const registration = {
      pushManager: { getSubscription: async () => null, subscribe: async () => subscription },
    };
    Object.defineProperty(navigator, "serviceWorker", {
      value: { register: async () => registration, ready: Promise.resolve(registration) },
      configurable: true,
    });
  }, answer);
}

test("the daily reminder: offered on Today, turned on with an hour in Profil, kept after a reload", async ({
  page,
}) => {
  await fakePush(page, "granted");
  await newAccount(page, "rem");
  // Out of the first visit: one subject.
  await page.goto("/accueil");
  const first = page.getByRole("region", { name: "Quelles matières as-tu ?" });
  await first.getByRole("button", { name: "Anglais" }).click();
  await first.getByRole("button", { name: "Ajouter 1 matière" }).click();
  await page.getByRole("button", { name: "Plus tard" }).click();
  await page.getByRole("button", { name: "Plus tard" }).click();
  await page.goto("/accueil");
  await page.getByRole("link", { name: /Un rappel par jour \?/ }).click();
  await expect(page).toHaveURL(/\/profil#rappel$/);

  const toggle = page.getByRole("switch", { name: "Rappel quotidien" });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await expect(page.getByText(/jamais tes notes dans le message/)).toBeVisible();
  await toggle.click();
  await expect(
    page.getByRole("status").filter({ hasText: "C'est noté : un rappel vers 18 h." }),
  ).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", { name: "20 h" }).click();
  await expect(page.getByRole("status").filter({ hasText: "un rappel vers 20 h" })).toBeVisible();

  await page.reload();
  await expect(page.getByText(/Rappel \(vers 20 h\)/)).toBeVisible();
  await expect(page.getByRole("switch", { name: "Rappel quotidien" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(page.getByRole("radio", { name: "20 h" })).toHaveAttribute("aria-checked", "true");

  // Once on, Today no longer offers it.
  await page.goto("/accueil");
  await expect(page.getByRole("link", { name: /Un rappel par jour \?/ })).toHaveCount(0);

  // Turned off again.
  await page.goto("/profil#rappel");
  await page.getByRole("switch", { name: "Rappel quotidien" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Rappel coupé." })).toBeVisible();
});

test("notifications refused: nothing is turned on and the person is told how to allow them", async ({
  page,
}) => {
  await fakePush(page, "denied");
  await newAccount(page, "remno");
  await page.goto("/profil#rappel");
  const toggle = page.getByRole("switch", { name: "Rappel quotidien" });
  await toggle.click();
  await expect(
    page.getByRole("status").filter({ hasText: "Les notifications n'ont pas été autorisées." }),
  ).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await expect(page.getByText(/bloquées pour Revio dans ce navigateur/)).toBeVisible();
});

test("the reminder route only answers the scheduled task", async ({ request }) => {
  expect((await request.post("/api/cron/reminders")).status()).toBe(401);
  expect(
    (
      await request.post("/api/cron/reminders", {
        headers: { Authorization: "Bearer wrong-secret-wrong-secret-wrong-1" },
      })
    ).status(),
  ).toBe(401);
  const ok = await request.post("/api/cron/reminders", {
    headers: { Authorization: `Bearer ${process.env.E2E_CRON_SECRET}` },
  });
  expect(ok.status()).toBe(200);
  const body = (await ok.json()) as Record<string, unknown>;
  expect(Object.keys(body).sort()).toEqual(["due", "failed", "removed", "sent"]);
});

test("the service worker is served at the root", async ({ request }) => {
  const sw = await request.get("/sw.js");
  expect(sw.status()).toBe(200);
  expect(sw.headers()["content-type"]).toMatch(/javascript/);
  expect(await sw.text()).toContain("showNotification");
});
