import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend, publishSession } from "./support/social";

// The feed as publications (D-108). Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("feed: a session is a publication; the stories show the friends; a double tap on the picture sends the bravo", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const open = async () => (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const a = await open();
  const b = await open();
  const alice = await newAccount(a, "mfa");
  const bob = await newAccount(b, "mfb");
  await befriend(a, b, bob);
  await publishSession(a, alice);

  await b.goto("/social");
  const feed = b.getByRole("region", { name: "Fil d'activité" });
  await expect(feed.getByRole("list", { name: "Stories de mes amis" })).toContainText(alice);
  await expect(feed.getByRole("link", { name: "Lancer ta séance" })).toHaveAttribute("href", "/focus");

  const post = feed.getByRole("article");
  await expect(post).toContainText("Séance Focus");
  await expect(post).toContainText(/\+\d+ XP/);
  const bravo = post.getByRole("button", { name: /Bravo/ });
  await expect(bravo).toHaveAttribute("aria-pressed", "false");
  await post.locator("[data-post-visual]").dblclick();
  await expect(bravo).toHaveAttribute("aria-pressed", "true");
  await expect(bravo).toContainText("· 1");

  // A second double tap does not take the bravo back.
  await post.locator("[data-post-visual]").dblclick();
  await expect(bravo).toHaveAttribute("aria-pressed", "true");

  // On her own post, Alice reads the bravo received and has no Bravo button.
  await a.goto("/social");
  const mine = a.getByRole("region", { name: "Fil d'activité" }).getByRole("article");
  await expect(mine).toContainText("1 bravo reçu");
  await expect(mine.getByRole("button", { name: /Bravo/ })).toHaveCount(0);
});
