import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";

// The foundations of the design (D-33): its colours, its typography, its menu. The first test needs no account.

const rgb = (r: number, g: number, b: number) => `rgb(${r}, ${g}, ${b})`;

// A public page, so it also runs without the fake Supabase server.
test("the colours and the fonts are the design's: violet button, dark violet-black text, Space Grotesk titles", async ({
  page,
}) => {
  await page.goto("/calculateur/note-a-viser");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toBeVisible();
  // Titles are Space Grotesk (next/font renames the family, but keeps its name inside).
  expect(await title.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(
    /Space_Grotesk|Space Grotesk/,
  );
  // The running text stays Inter.
  expect(await page.locator("body").evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Inter/);
  // The text colour is #1A1030, never pure black.
  expect(await page.getByRole("main").evaluate((el) => getComputedStyle(el).color)).toBe(rgb(26, 16, 48));
  // The main button is the design's violet #7B2FF7, flat (no bottom edge), with the organic corners.
  const button = page.getByRole("link", { name: "Créer un compte" });
  const style = await button.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      bg: s.backgroundColor,
      shadow: s.boxShadow,
      tl: s.borderTopLeftRadius,
      tr: s.borderTopRightRadius,
    };
  });
  expect(style.bg).toBe(rgb(123, 47, 247));
  expect(style.shadow).toBe("none");
  expect(style.tl).not.toBe(style.tr); // irregular corners, not a uniform radius
});

test.describe("the menu (connected)", () => {
  test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

  async function chooseSidebar(page: Page) {
    await page.goto("/profil");
    await page
      .getByRole("group", { name: "Disposition du menu" })
      .getByText("Barre latérale à gauche", { exact: true })
      .click();
    await expect(page.getByText("Disposition enregistrée.")).toBeVisible();
  }

  test("the sidebar is a floating Deep Violet panel, the page title is left-aligned in Space Grotesk", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await newAccount(page, "dsx");
    await chooseSidebar(page);
    await page.goto("/social");

    const panel = page.getByRole("complementary", { name: "Menu" });
    await expect(panel).toBeVisible();
    // Deep Violet #332A8F, not black.
    expect(await panel.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(rgb(51, 42, 143));
    // Floating: a margin above and to the left, rounded corners that are not all the same.
    const box = (await panel.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(20);
    expect(box.y).toBeGreaterThanOrEqual(20);
    const radii = await panel.evaluate((el) => {
      const s = getComputedStyle(el);
      return [
        s.borderTopLeftRadius,
        s.borderTopRightRadius,
        s.borderBottomRightRadius,
        s.borderBottomLeftRadius,
      ];
    });
    expect(new Set(radii).size).toBeGreaterThan(1);
    // The entries of the design, the gradient button.
    const nav = panel.getByRole("navigation", { name: "Navigation principale" });
    await expect(nav.getByRole("link")).toHaveText(["Accueil", "Notes", "Social", "Agenda"]);
    await expect(panel.getByRole("link", { name: "Réviser maintenant" })).toBeVisible();

    // The title is on the left of the page, in Space Grotesk, under its own small line.
    const title = page.getByRole("heading", { level: 1, name: "Social" });
    const titleBox = (await title.boundingBox())!;
    expect(titleBox.x).toBeLessThan(box.x + box.width + 80);
    expect(await title.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(
      /Space_Grotesk|Space Grotesk/,
    );
  });

  test("a friend request shows on the Social entry as a badge", async ({ browser }) => {
    const a = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    const b = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await newAccount(a, "bga");
    const bob = await newAccount(b, "bgb");
    await chooseSidebar(b);

    await a.goto("/social");
    await a.getByLabel("Pseudo de ton ami").fill(bob);
    await a.getByRole("button", { name: "Rechercher" }).click();
    await a.getByRole("button", { name: "Ajouter", exact: true }).click();
    await expect(a.getByRole("button", { name: "Ajouter", exact: true })).toHaveCount(0);

    await b.goto("/accueil");
    const social = b
      .getByRole("complementary", { name: "Menu" })
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: /Social/ });
    await expect(social).toContainText("1");
    await expect(social).toContainText("nouveau");
  });

  test("on a phone the bar is a floating pill with the Réviser button raised in the middle", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await newAccount(page, "dsd");
    await chooseSidebar(page);
    await page.goto("/accueil");

    const dock = page.getByRole("navigation", { name: "Navigation principale" });
    await expect(dock).toBeVisible();
    expect(await dock.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(rgb(51, 42, 143));
    const box = (await dock.boundingBox())!;
    // Floating: it does not touch the edges of the screen.
    expect(box.x).toBeGreaterThanOrEqual(12);
    expect(box.x + box.width).toBeLessThanOrEqual(390 - 12);
    expect(box.y + box.height).toBeLessThanOrEqual(800 - 12);
    // The Réviser blob goes up above the bar.
    const bolt = (await dock.getByRole("link", { name: "Réviser" }).boundingBox())!;
    expect(bolt.y).toBeLessThan(box.y);
    expect(bolt.width).toBeGreaterThanOrEqual(56);
  });
});
