import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { publishSession } from "./support/social";

// Revio on the home screen (D-137). Connected scenario: see docs/E2E.md.
const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";

test("the manifest and the icons are public, and the page points to them", async ({ request, page }) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  const body = await manifest.json();
  expect(body).toMatchObject({ name: "Revio", display: "standalone", start_url: "/accueil" });
  for (const icon of body.icons as { src: string }[]) {
    const res = await request.get(icon.src);
    expect(res.ok(), icon.src).toBe(true);
    expect(res.headers()["content-type"]).toContain("image/png");
  }
  expect((await request.get("/apple-icon")).ok()).toBe(true);
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", /manifest\.webmanifest/);
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "Revio");
});

test.describe("connected", () => {
  test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

  test("iPhone: after a first session, Today explains the Share menu; « ne plus proposer » is kept", async ({
    browser,
  }) => {
    const page = await (
      await browser.newContext({ userAgent: IPHONE_SAFARI, viewport: { width: 390, height: 844 } })
    ).newPage();
    const username = await newAccount(page, "ios");
    await page.goto("/accueil");
    await expect(page.getByRole("button", { name: /Revio sur ton écran d'accueil/ })).toHaveCount(0);

    await publishSession(page, username);
    await page.goto("/accueil");
    const row = page.getByRole("button", { name: /Revio sur ton écran d'accueil/ });
    await row.click();
    await expect(page.getByText("Sur l'écran d'accueil », puis « Ajouter »", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Ne plus proposer d'ajouter Revio à l'écran d'accueil" }).click();
    await expect(row).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Revio sur ton écran d'accueil/ })).toHaveCount(0);

    // Profil keeps the explanation, whatever was dismissed.
    await page.goto("/profil#installer");
    await expect(page.locator("#installer")).toContainText("Touche");
    await expect(page.locator("#installer")).toContainText("Sur l'écran d'accueil");
  });

  test("Android: the row opens the browser's own install window", async ({ page }) => {
    const username = await newAccount(page, "andr");
    await publishSession(page, username);
    await page.goto("/accueil");
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    // The browser offers its install window: the row uses it.
    await page.evaluate(() => {
      const e = new Event("beforeinstallprompt") as Event & Record<string, unknown>;
      e.prompt = () => {
        (window as unknown as Record<string, boolean>).__prompted = true;
        return Promise.resolve();
      };
      e.userChoice = Promise.resolve({ outcome: "accepted" });
      window.dispatchEvent(e);
    });
    await page.getByRole("button", { name: /Revio sur ton écran d'accueil/ }).click();
    expect(await page.evaluate(() => (window as unknown as Record<string, boolean>).__prompted)).toBe(true);
  });

  test("already on the home screen: nothing is offered", async ({ browser }) => {
    const context = await browser.newContext({ userAgent: IPHONE_SAFARI });
    await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
    const page = await context.newPage();
    const username = await newAccount(page, "inst");
    await publishSession(page, username);
    await page.goto("/accueil");
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Revio sur ton écran d'accueil/ })).toHaveCount(0);
    await page.goto("/profil#installer");
    await expect(page.locator("#installer")).toContainText("Revio est déjà sur ton écran d'accueil");
  });
});
