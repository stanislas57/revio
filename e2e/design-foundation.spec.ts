import { expect, test } from "@playwright/test";

// The foundations of the design (D-33): its colours and its typography. No account needed.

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
