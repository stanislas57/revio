import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend, openBuddy } from "./support/social";

// The binôme sheet follows the finger from its handle and closes when pulled down (D-150). Connected: docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

async function pull(page: Page, dy: number, steps: number) {
  // Let the opening slide finish before measuring where the handle is.
  await page.waitForTimeout(400);
  const box = (await page.locator("[data-sheet-grabber]").boundingBox())!;
  const x = box.x + box.width / 3;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + dy, { steps });
}

test("the binôme sheet is dragged down from its handle: it follows, springs back, or closes", async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const friend = await (await browser.newContext()).newPage();
  await newAccount(page, "drag");
  const friendName = await newAccount(friend, "drgf");
  // The pill appears once there is a friend to pair with.
  await befriend(page, friend, friendName);
  await page.goto("/social");
  await openBuddy(page);
  const sheet = page.getByRole("dialog");

  // A short, slow pull: the sheet follows the finger, then comes back when let go.
  await pull(page, 60, 20);
  await expect(sheet).toHaveAttribute("style", /translateY\(60px\)/);
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect(sheet).toBeVisible();
  await expect(sheet).not.toHaveAttribute("style", /translateY\(60px\)/);

  // A long pull closes it; the pill opens it again, in place.
  await pull(page, 450, 15);
  await page.mouse.up();
  await expect(sheet).toHaveCount(0);
  const card = await openBuddy(page);
  await expect(card).toBeInViewport();
  await expect(page.getByRole("dialog")).not.toHaveAttribute("style", /translateY/);

  // The close button of the strip still works on its own.
  await page.getByRole("dialog").getByRole("button", { name: "Fermer" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
