import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend, publishSession } from "./support/social";

// The feed as publications (D-108). Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("feed: a session is a publication; the stories show the friends; a double tap on the picture is a like", async ({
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
  const heart = post.getByRole("button", { name: /Réagir : cœur/ });
  await expect(heart).toHaveAttribute("aria-pressed", "false");
  // A double click on the picture is a like: the heart button turns on and a big heart pops; the bravo is untouched.
  await post.locator("[data-post-visual]").dblclick();
  await expect(post.locator("[data-like-burst]")).toHaveCount(1);
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(heart).toHaveAccessibleName("Réagir : cœur (1)");
  await expect(bravo).toHaveAttribute("aria-pressed", "false");

  // A second double tap does not take the like back.
  await post.locator("[data-post-visual]").dblclick();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await b.reload();
  await expect(feed.getByRole("article").getByRole("button", { name: /Réagir : cœur/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await bravo.click();
  await expect(bravo).toHaveAttribute("aria-pressed", "true");
  await expect(bravo).toContainText("· 1");

  // On her own post, Alice reads the bravo received and has no Bravo button.
  await a.goto("/social");
  const mine = a.getByRole("region", { name: "Fil d'activité" }).getByRole("article");
  await expect(mine).toContainText("1 bravo reçu");
  await expect(mine.getByRole("button", { name: /Bravo/ })).toHaveCount(0);
});

test("a double tap on a phone likes the picture", async ({ browser }) => {
  test.setTimeout(120_000);
  const a = await (await browser.newContext()).newPage();
  const b = await (
    await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  ).newPage();
  const alice = await newAccount(a, "mta");
  const bob = await newAccount(b, "mtb");
  await befriend(a, b, bob);
  await publishSession(a, alice);

  await b.goto("/social");
  const post = b.getByRole("region", { name: "Fil d'activité" }).getByRole("article");
  const heart = post.getByRole("button", { name: /Réagir : cœur/ });
  await expect(heart).toHaveAttribute("aria-pressed", "false");
  const visual = post.locator("[data-post-visual]");
  await visual.tap();
  await visual.tap();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(heart).toHaveAccessibleName("Réagir : cœur (1)");
});
