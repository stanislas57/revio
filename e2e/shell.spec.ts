import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";

// The menu: one horizontal bar at the top of every connected page, on every size.
// Connected scenario: `npm run test:e2e:connected`.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("the bar lists four entries on one row and marks the current one", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await newAccount(page, "shell");
  await page.goto("/social");
  await expect(page.getByRole("complementary", { name: "Menu" })).toHaveCount(0);
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await expect(nav.getByRole("link")).toHaveText(["Accueil", "Notes", "Social", "Réviser"]);
  await expect(nav.locator('a[aria-current="page"]')).toHaveText("Social");
  const tops = await nav
    .getByRole("link")
    .evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  // A sub-page belongs to its entry.
  await page.goto("/notes/temps");
  await expect(nav.locator('a[aria-current="page"]')).toHaveText("Notes");
});

test("the header holds the profile, the theme switch and sign out", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await newAccount(page, "shell");
  await page.goto("/accueil");
  const header = page.getByRole("banner");
  await header.getByRole("link", { name: /Mon profil/ }).click();
  await expect(page).toHaveURL(/\/profil$/);
  await header.getByRole("button", { name: /mode sombre/ }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await header.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/(connexion|$)/);
});

test("the bar can be used with the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await newAccount(page, "shell");
  await page.goto("/accueil");
  const link = page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("link", { name: "Notes", exact: true });
  await link.focus();
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/notes$/);
});

test("on mobile the four targets all fit, at least 44 px high", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await newAccount(page, "navm");
  await page.goto("/profil");
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await expect(nav).toHaveCount(1);
  expect(await nav.getByRole("list").evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
  await expect(nav.getByRole("link", { name: "Réviser" })).toBeInViewport({ ratio: 1 });
  const small = await nav
    .getByRole("link")
    .evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 44).length);
  expect(small).toBe(0);
});

test("on mobile the row of entries is centred under the logo bar, on every tab and width", async ({
  page,
}) => {
  await newAccount(page, "navc");
  for (const width of [360, 390, 430]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/accueil", "/notes", "/social", "/focus"]) {
      await page.goto(path);
      const gaps = await page.evaluate(() => {
        const strip = document.querySelector('nav[aria-label="Navigation principale"] ul')!;
        const links = [...strip.children].map((li) => li.getBoundingClientRect());
        return { left: links[0]!.left, right: window.innerWidth - links[links.length - 1]!.right };
      });
      // The space left of the first entry and right of the last one are the same (within 2 px).
      expect(Math.abs(gaps.left - gaps.right), `${width} px, ${path}`).toBeLessThanOrEqual(2);
    }
  }
});
