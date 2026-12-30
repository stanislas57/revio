import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";

// One menu on every screen (D-73): the bottom bar of variant B (D-90), Notes, the raised « Réviser » button, Forêt and
// Amis; no sidebar and no bar at the top. Connected scenario: `npm run test:e2e:connected`.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const SIZES = [
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "desktop", width: 1440, height: 900 },
];

const dock = (page: Page) => page.getByRole("navigation", { name: "Navigation principale" });

for (const size of SIZES) {
  test(`${size.name}: the bottom bar is the only menu, centred, its five targets evenly spaced`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await newAccount(page, "dock");
    await page.goto("/social");
    await expect(dock(page)).toHaveCount(1);
    await expect(page.getByRole("complementary")).toHaveCount(0);
    const nav = dock(page);
    await expect(nav.getByRole("link")).toHaveText(["Aujourd'hui", "Notes", "Réviser", "Forêt", "Amis"]);
    await expect(nav.locator('a[aria-current="page"]')).toHaveText("Amis");

    const box = (await nav.boundingBox())!;
    // At the bottom, floating, centred, never wider than 560 px.
    expect(box.y + box.height).toBeLessThanOrEqual(size.height - 12);
    expect(box.y + box.height).toBeGreaterThan(size.height - 120);
    expect(box.width).toBeLessThanOrEqual(560);
    expect(Math.abs(box.x + box.width / 2 - size.width / 2)).toBeLessThanOrEqual(2);
    // The five targets are spread evenly: the gaps between their centres differ by 2 px at most.
    const centres = await nav
      .locator(":scope > ul > li")
      .evaluateAll((els) =>
        els.map((e) => e.getBoundingClientRect().x + e.getBoundingClientRect().width / 2),
      );
    const gaps = centres.slice(1).map((c, i) => c - centres[i]!);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(2);
    // Every target is at least 44 px high, and the Réviser blob goes up above the bar.
    const small = await nav
      .locator("a")
      .evaluateAll((els) =>
        els
          .map((e) => ({ t: e.textContent, h: Math.round(e.getBoundingClientRect().height) }))
          .filter((x) => x.h < 43.5),
      );
    expect(small).toEqual([]);
    const bolt = (await nav.getByRole("link", { name: "Réviser" }).locator("span").first().boundingBox())!;
    expect(bolt.y).toBeLessThan(box.y);
    expect(bolt.width).toBeGreaterThanOrEqual(56);
    // No horizontal scroll.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
  });
}

test("a tab navigates, Réviser opens Focus and the forest has its own tab", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await newAccount(page, "dock");
  await page.goto("/notes");
  await dock(page).getByRole("link", { name: "Notes" }).click();
  await expect(page).toHaveURL(/\/notes$/);
  // A sub-page belongs to its tab.
  await page.goto("/notes/temps");
  await expect(dock(page).locator('a[aria-current="page"]')).toHaveText("Notes");
  await dock(page).getByRole("link", { name: "Réviser" }).click();
  await expect(page).toHaveURL(/\/focus$/);
  await expect(dock(page).getByRole("link", { name: "Réviser" })).toHaveAttribute("aria-current", "page");
  await dock(page).getByRole("link", { name: "Forêt" }).click();
  await expect(page).toHaveURL(/\/profil\/foret$/);
  await expect(dock(page).locator('a[aria-current="page"]')).toHaveText("Forêt");
});

test("the header holds the avatar (profile), the theme and sign out", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await newAccount(page, "dock");
  await page.goto("/notes");
  // Variant B (D-94): everything without a tab is in the menu behind « TOI ».
  const header = page.getByRole("banner");
  const plus = header.getByRole("button", { name: /^Plus/ });
  await expect(plus).toHaveText("TOI");
  await plus.click();
  await page.getByRole("menuitem", { name: "Mon profil et mon niveau" }).click();
  await expect(page).toHaveURL(/\/profil$/);
  // The profile has no tab: none is marked.
  await expect(dock(page).locator('a[aria-current="page"]')).toHaveCount(0);
  // Nothing left to choose about the menu.
  await expect(page.getByRole("group", { name: "Disposition du menu" })).toHaveCount(0);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await plus.click();
  await page.getByRole("menuitem", { name: /mode sombre/ }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.locator("html")).toHaveClass(/dark/);
  await plus.click();
  await page.getByRole("menuitem", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/(connexion|$)/);
});

test("the bar can be used with the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await newAccount(page, "dock");
  await page.goto("/notes");
  const link = dock(page).getByRole("link", { name: "Notes", exact: true });
  await link.focus();
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/notes$/);
});

for (const size of [SIZES[0]!, SIZES[2]!]) {
  test(`${size.name}: the bar never hides the end of a page`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await newAccount(page, "dock");
    await page.goto("/profil");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const dockTop = await dock(page).evaluate((n) => n.getBoundingClientRect().top);
    const lastBottom = await page
      .locator("main > *")
      .last()
      .evaluate((n) => n.getBoundingClientRect().bottom);
    expect(lastBottom).toBeLessThanOrEqual(dockTop + 1);
  });
}

test("a friend request shows on the Amis tab as a badge", async ({ browser }) => {
  const a = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const b = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await newAccount(a, "bga");
  const bob = await newAccount(b, "bgb");

  await a.goto("/social");
  await a.getByLabel("Pseudo de ton ami").fill(bob);
  await a.getByRole("button", { name: "Rechercher" }).click();
  await a.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(a.getByRole("button", { name: "Ajouter", exact: true })).toHaveCount(0);

  await b.goto("/notes");
  const social = dock(b).getByRole("link", { name: /Amis/ });
  await expect(social).toContainText("1");
  await expect(social).toContainText("nouveau");
});
