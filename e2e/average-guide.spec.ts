import { expect, test } from "@playwright/test";

const PATH = "/guides/calculer-moyenne-coefficients";

// Public guide "calculer sa moyenne avec des coefficients": readable signed out.
test.describe("weighted average guide", () => {
  test("is reachable signed out, with the formula and the convention notice", async ({ page }) => {
    const response = await page.goto(PATH);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL(new RegExp(`${PATH}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    const main = page.getByRole("main");
    await expect(main).toContainText("somme des (note sur 20 × coefficient) ÷ somme des coefficients");
    await expect(main).toContainText("convention Revio, pas la règle officielle d'un établissement");
    await expect(main.getByRole("row", { name: /Partiel/ })).toContainText("33/60");
    await expect(main).toContainText("61 ÷ 5 = 12,2/20");
  });

  test("has its title, description and canonical address", async ({ page }) => {
    await page.goto(PATH);
    await expect(page).toHaveTitle("Comment calculer sa moyenne avec des coefficients (exemples)");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /moyenne pondérée/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${PATH}$`));
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  });

  test("links to the calculator, and the calculator links back", async ({ page }) => {
    await page.goto(PATH);
    await page.getByRole("link", { name: "Calculer ma note à viser" }).click();
    await expect(page).toHaveURL(/\/calculateur\/note-a-viser$/);
    await page.getByRole("link", { name: "Comment calculer sa moyenne avec des coefficients" }).click();
    await expect(page).toHaveURL(new RegExp(`${PATH}$`));
  });

  test("is listed in the sitemap and not blocked by robots.txt", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain(PATH);
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).not.toContain("Disallow: /guides");
  });

  test("does not scroll horizontally, even at 320 px", async ({ page }) => {
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await page.goto(PATH);
    expect(await overflow()).toBe(0);
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await overflow()).toBe(0);
  });
});
