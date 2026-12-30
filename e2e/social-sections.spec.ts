import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend, publishSession } from "./support/social";

// The Social page as a few small sections (D-55). Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("social: small sections with air between them, and the feed shows three sessions then a fold", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const open = async () => (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
  const a = await open();
  const b = await open();
  const alice = await newAccount(a, "sca");
  const bob = await newAccount(b, "scb");
  await befriend(a, b, bob);
  for (let i = 0; i < 4; i++) await publishSession(a, alice);

  await b.goto("/social");
  const feed = b.getByRole("region", { name: "Fil d'activité" });
  const friends = b.getByRole("region", { name: /^Mes amis \(1\)/ });
  // « Ajouter un ami » lives inside « Mes amis » (D-139).
  const add = friends.getByRole("region", { name: "Ajouter un ami" });
  await expect(add).toBeVisible();
  const boxes = [await feed.boundingBox(), await friends.boundingBox()];
  // Stacked, each one a card with its own background, and at least 20 px of air between two sections.
  for (let i = 1; i < boxes.length; i++) {
    expect(boxes[i]!.y - (boxes[i - 1]!.y + boxes[i - 1]!.height)).toBeGreaterThanOrEqual(20);
  }
  for (const section of [feed, friends]) {
    const bg = await section.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(bg).not.toBe("rgba(0, 0, 0, 0)");
  }
  expect(
    await b.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);

  // Four sessions: three are shown, the fourth is one tap away.
  await expect(feed.locator("article:visible")).toHaveCount(3);
  await feed.getByText("Voir 1 autre séance").click();
  await expect(feed.locator("article:visible")).toHaveCount(4);
});
