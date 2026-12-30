import { expect, test } from "@playwright/test";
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
  // The text colour is #0A3734 (Forêt marine, D-126), never pure black.
  expect(await page.getByRole("main").evaluate((el) => getComputedStyle(el).color)).toBe(rgb(10, 55, 52));
  // The main button is the sea green #137C58 (D-126), flat (no bottom edge), with the organic corners.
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
  expect(style.bg).toBe(rgb(19, 124, 88));
  expect(style.shadow).toBe("none");
  expect(style.tl).not.toBe(style.tr); // irregular corners, not a uniform radius
});

test.describe("the menu (connected)", () => {
  test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

  test("the bar is a floating Deep Violet pill, the page title is left-aligned in Space Grotesk", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await newAccount(page, "dsx");
    await page.goto("/social");

    const dock = page.getByRole("navigation", { name: "Navigation principale" });
    await expect(dock).toBeVisible();
    // Deep sea green #0B4C46, not black, with corners that are not all the same.
    expect(await dock.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(rgb(11, 76, 70));
    const radii = await dock.evaluate((el) => {
      const s = getComputedStyle(el);
      return [
        s.borderTopLeftRadius,
        s.borderTopRightRadius,
        s.borderBottomRightRadius,
        s.borderBottomLeftRadius,
      ];
    });
    expect(new Set(radii).size).toBeGreaterThan(1);

    // The title is on the left of the page column, in Space Grotesk.
    const title = page.getByRole("heading", { level: 1, name: "Mes amis" });
    const titleBox = (await title.boundingBox())!;
    expect(titleBox.x).toBeLessThan((1440 - 1152) / 2 + 80);
    expect(await title.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(
      /Space_Grotesk|Space Grotesk/,
    );
  });
});
