import { expect, test, type Locator, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { publishSession } from "./support/social";

// D-116: the owner arranges « Ma forêt » by dragging the trees; each place is saved. Connected scenario: docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

/** The centre of a tree's foot, on the screen. */
async function foot(tree: Locator): Promise<{ x: number; y: number }> {
  const box = (await tree.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height - 4 };
}

const treeTransform = (page: Page, id: string) =>
  page.locator(`[data-testid=forest-scene] [data-session="${id}"]`).getAttribute("transform");

test("a tree dragged to a new place stays there, and can be put back", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const me = await newAccount(page, "far");
  await publishSession(page, me);
  await page.goto("/profil/foret");

  const scene = page.getByTestId("forest-scene");
  const tree = scene.locator("[data-session]").first();
  const id = (await tree.getAttribute("data-session"))!;
  const before = await treeTransform(page, id);

  // Out of the arranging mode, a tree only tells about itself.
  await page.getByRole("button", { name: "Déplacer mes arbres" }).click();
  await expect(scene).toHaveAttribute("data-arranging", "true");

  const from = await foot(tree);
  const sceneBox = (await scene.boundingBox())!;
  const to = { x: sceneBox.x + sceneBox.width * 0.15, y: sceneBox.y + sceneBox.height * 0.85 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 5 });
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole("status").filter({ hasText: "C'est enregistré." })).toBeVisible();
  const moved = await treeTransform(page, id);
  expect(moved).not.toBe(before);

  // Saved: the place survives a reload, here and on « Réviser ».
  await page.reload();
  expect(await treeTransform(page, id)).toBe(moved);
  await expect(scene.locator(`[data-session="${id}"]`)).toHaveAttribute("data-moved", "");
  await page.goto("/focus");
  expect(await treeTransform(page, id)).toBe(moved);

  // Without dragging: touch the tree, then the place where it goes.
  await page.goto("/profil/foret");
  await page.getByRole("button", { name: "Déplacer mes arbres" }).click();
  await scene.getByRole("button", { name: /^Déplacer :/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "touche l'endroit" })).toBeVisible();
  // The point is relative to the scene: Playwright scrolls it into view first.
  await scene.click({ position: { x: sceneBox.width * 0.8, y: sceneBox.height * 0.7 } });
  await expect(page.getByRole("status").filter({ hasText: "C'est enregistré." })).toBeVisible();
  const tapped = await treeTransform(page, id);
  expect(tapped).not.toBe(moved);

  // With the keyboard: arrows move the focused tree.
  await scene.getByRole("button", { name: /^Déplacer :/ }).focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("status").filter({ hasText: "C'est enregistré." })).toBeVisible();
  expect(await treeTransform(page, id)).not.toBe(tapped);

  // Put back at its automatic place.
  await scene.getByRole("button", { name: /^Déplacer :/ }).click();
  await page.getByRole("button", { name: "Remettre à sa place" }).click();
  await expect(page.getByRole("status").filter({ hasText: "est revenu à sa place" })).toBeVisible();
  await page.getByRole("button", { name: "Terminé" }).click();
  await page.reload();
  expect(await treeTransform(page, id)).toBe(before);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});
