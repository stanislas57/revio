import { expect, test, type Browser, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend } from "./support/social";
import { chooseFreeTimer } from "./support/focus";

// « Rejoindre » a friend in a session. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const open = async (browser: Browser): Promise<Page> =>
  (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();

test("a friend joins a running session; the host is told, and can refuse to be joined", async ({
  browser,
}) => {
  const a = await open(browser);
  const b = await open(browser);
  const alice = await newAccount(a, "joa");
  const bob = await newAccount(b, "job");
  await befriend(a, b, bob);

  await a.goto("/focus");
  await chooseFreeTimer(a);
  await a.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(a.getByLabel("Séance en cours")).toBeVisible();

  await b.goto("/social");
  await b.getByRole("button", { name: `Rejoindre @${alice}` }).click();
  await expect(b).toHaveURL(/\/focus$/);
  await expect(b.getByLabel("Séance en cours")).toBeVisible();

  await a.goto("/social/notifications");
  await expect(a.getByText("t'a rejoint en révision.")).toHaveCount(1);

  // Alice turns it off in her settings: the arrow is gone for Bob.
  await a.goto("/profil#reglages");
  await a.getByLabel("Accepter qu'on me rejoigne").uncheck();
  await a.getByRole("button", { name: "Enregistrer les réglages" }).click();
  await expect(a.getByRole("status").filter({ hasText: /enregistr/i })).toBeVisible();
  await b.goto("/social");
  await expect(b.getByRole("region", { name: "En révision maintenant" })).toBeVisible();
  await expect(b.getByRole("button", { name: `Rejoindre @${alice}` })).toHaveCount(0);
});
