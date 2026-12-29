import { expect, test, type Locator, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { publishSession } from "./support/social";

// D-116: on « Ma forêt », the owner presses a tree and drags it; the place is saved. A press without moving still tells
// about the tree. Connected scenario: docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const transform = (page: Page, id: string) =>
  page.locator(`[data-testid=forest-scene] [data-session="${id}"]`).getAttribute("transform");

async function dragTo(page: Page, tree: Locator, scene: Locator, fx: number, fy: number) {
  await scene.scrollIntoViewIfNeeded();
  const b = (await tree.boundingBox())!;
  const s = (await scene.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height - 4);
  await page.mouse.down();
  await page.mouse.move(s.x + s.width * fx, s.y + s.height * fy, { steps: 8 });
  await page.mouse.up();
}

test("a tree dragged to a new place stays there, with no button to press", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const me = await newAccount(page, "far");
  await publishSession(page, me);
  await page.goto("/profil/foret");

  const scene = page.getByTestId("forest-scene");
  const tree = scene.locator("[data-session]").first();
  const id = (await tree.getAttribute("data-session"))!;
  const before = await transform(page, id);
  await expect(page.getByRole("button", { name: /Déplacer|Terminé|Remettre/ })).toHaveCount(0);

  const saved = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().includes("/profil/foret"),
  );
  await dragTo(page, tree, scene, 0.15, 0.85);
  expect((await saved).ok()).toBe(true);
  const moved = await transform(page, id);
  expect(moved).not.toBe(before);
  // A drag does not open the tree's details.
  await expect(page.getByRole("button", { name: "Fermer" })).toHaveCount(0);

  // Saved: the place survives a reload, here and on « Réviser ».
  await page.reload();
  expect(await transform(page, id)).toBe(moved);
  await expect(scene.locator(`[data-session="${id}"]`)).toHaveAttribute("data-moved", "");
  await page.goto("/focus");
  expect(await transform(page, id)).toBe(moved);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("a tree dragged to the back of the forest shrinks, and grows again towards the front (D-117)", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const me = await newAccount(page, "fdp");
  await publishSession(page, me);
  await page.goto("/profil/foret");
  const scene = page.getByTestId("forest-scene");
  const tree = scene.locator("[data-session]").first();
  const id = (await tree.getAttribute("data-session"))!;
  const scale = async () => Number(/scale\(([\d.]+)\)/.exec((await transform(page, id)) ?? "")?.[1]);
  const start = await scale();

  // On the hills at the back: well smaller.
  await dragTo(page, tree, scene, 0.5, 0.3);
  await expect.poll(scale).toBeLessThan(start * 0.6);
  await page.reload();
  expect(await scale()).toBeLessThan(start * 0.6);

  // Back to the front: bigger than where it started.
  await dragTo(page, scene.locator(`[data-session="${id}"]`), scene, 0.5, 0.95);
  await expect.poll(scale).toBeGreaterThan(start);
});
