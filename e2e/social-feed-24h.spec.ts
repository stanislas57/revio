import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend, publishSession } from "./support/social";

// The feed keeps each publication 24 hours (D-125), then it leaves to make room for the new ones. Connected
// scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

async function agePosts(username: string, hours: number) {
  const res = await fetch(`${FAKE_URL}/__test/age-posts`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username, hours }),
  });
  expect(res.ok).toBe(true);
}

test("a publication shows for 24 hours, then leaves the feed for the new ones", async ({ browser }) => {
  test.setTimeout(150_000);
  const open = async () => (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const a = await open();
  const b = await open();
  const alice = await newAccount(a, "f24a");
  const bob = await newAccount(b, "f24b");
  await befriend(a, b, bob);
  await publishSession(a, alice);

  await b.goto("/social");
  const feed = b.getByRole("region", { name: "Fil d'activité" });
  // The 24 hours are not announced on screen (D-125).
  await expect(feed).not.toContainText("24 h");
  await expect(feed.getByRole("article")).toHaveCount(1);

  // 23 hours later it is still there.
  await agePosts(alice, 23);
  await b.reload();
  await expect(feed.getByRole("article")).toHaveCount(1);

  // Past 24 hours it is gone, for her friend as for her.
  await agePosts(alice, 2);
  await b.reload();
  await expect(feed.getByRole("article")).toHaveCount(0);
  await expect(feed).toContainText("Aucune activité récente");
  await a.goto("/social");
  await expect(a.getByRole("region", { name: "Fil d'activité" }).getByRole("article")).toHaveCount(0);

  // A new session takes its place.
  await publishSession(a, alice);
  await b.reload();
  await expect(feed.getByRole("article")).toHaveCount(1);
});
