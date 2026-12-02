import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";

// Réglages > Apparence: the menu in a horizontal bar at the top (default) or on the left, saved on the account.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const SIDEBAR = "Barre latérale à gauche";
const TOP = "Barre horizontale en haut";

test("the layout switches at once, is saved on the account and survives a reload", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await newAccount(page, "navl");
  await page.goto("/profil#apparence");

  // Default: the top bar, with the two preview cards offered.
  await expect(page.getByRole("complementary")).toHaveCount(0);
  const group = page.getByRole("group", { name: "Disposition du menu" });
  await expect(group.getByRole("radio", { name: new RegExp(TOP) })).toBeChecked();
  await expect(group.getByRole("radio", { name: new RegExp(SIDEBAR) })).not.toBeChecked();
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await expect(nav.getByRole("link")).toHaveText(["Accueil", "Notes", "Social", "Réviser"]);
  // On the profile no entry is marked (it has none): on Notes, Notes is.
  await expect(nav.locator('a[aria-current="page"]')).toHaveCount(0);
  // Icons and names, in one horizontal line (every entry on the same row).
  const tops = await nav
    .getByRole("link")
    .evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);

  // Choose the sidebar, then come back to the top bar.
  await group.getByText(SIDEBAR, { exact: true }).click();
  await expect(page.getByRole("complementary")).toBeVisible();
  await group.getByText(TOP, { exact: true }).click();
  await expect(page.getByText("Disposition enregistrée.")).toBeVisible();
  await expect(page.getByRole("complementary")).toHaveCount(0);

  // Saved on the account: still there after a reload and on another page.
  await page.reload();
  await expect(page.getByRole("complementary")).toHaveCount(0);
  await nav.getByRole("link", { name: "Social" }).click();
  await expect(page).toHaveURL(/\/social$/);
  await expect(page.getByRole("navigation", { name: "Navigation principale" })).toBeVisible();

  // A second device (empty localStorage) gets the saved layout from the account.
  const other = await page
    .context()
    .browser()!
    .newContext({ storageState: await page.context().storageState() });
  const second = await other.newPage();
  await second.goto("/accueil");
  await expect(second.getByRole("complementary")).toHaveCount(0);
  await other.close();

  // Back to the sidebar.
  await page.goto("/profil#apparence");
  await page.getByRole("group", { name: "Disposition du menu" }).getByText(SIDEBAR, { exact: true }).click();
  await expect(page.getByRole("complementary")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("complementary")).toBeVisible();
});

test("on mobile the top bar has four targets that all fit, and replaces the bottom bar", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await newAccount(page, "navm");
  await page.goto("/profil#apparence");

  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await expect(nav).toHaveCount(1);
  await expect(nav.getByRole("link", { name: "Accueil" })).toBeVisible();
  // Four targets (D-63) fit in 375 px, without sliding: only the current tab writes its name, the others are icons.
  const strip = nav.getByRole("list");
  expect(await strip.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
  await expect(nav.getByRole("link", { name: "Réviser" })).toBeInViewport({ ratio: 1 });
  // Targets stay at least 44 px high.
  const small = await nav
    .getByRole("link")
    .evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 44).length);
  expect(small).toBe(0);
});

test("the cards are radios: Space on the focused one switches the layout", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await newAccount(page, "navk");
  await page.goto("/profil#apparence");
  const sidebar = page.getByRole("radio", { name: new RegExp(SIDEBAR) });
  await sidebar.focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("Disposition enregistrée.")).toBeVisible();
  await expect(sidebar).toBeChecked();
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
