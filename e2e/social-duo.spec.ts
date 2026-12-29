import { expect, test, type Browser, type Page } from "@playwright/test";
import { chooseFreeTimer } from "./support/focus";
import { newAccount } from "./support/new-account";
import { befriend } from "./support/social";

// Variant B (D-93): the duo first on « Social », « Encourager » once a day, « Rejoindre » the buddy.
// Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const open = async (browser: Browser, width = 390): Promise<Page> =>
  (await browser.newContext({ viewport: { width, height: 844 } })).newPage();

test("an empty duo is explained and points to adding a friend", async ({ browser }) => {
  const a = await open(browser);
  await newAccount(a, "duo0");
  await a.goto("/social");
  const duo = a.getByRole("region", { name: "Ton binôme" });
  await expect(duo).toBeVisible();
  await expect(duo).toContainText("votre série commune grandit");
  await expect(duo.getByRole("link", { name: "Ajoute d'abord un ami" })).toHaveAttribute(
    "href",
    "#ajouter-ami",
  );
  // The duo comes before the feed.
  const [duoTop, feedTop] = await Promise.all([
    duo.boundingBox(),
    a.getByRole("region", { name: "Fil d'activité" }).boundingBox(),
  ]);
  expect(duoTop!.y).toBeLessThan(feedTop!.y);
  expect(
    await a.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("buddies cheer each other once a day and join a running session", async ({ browser }) => {
  const a = await open(browser);
  const b = await open(browser, 1280);
  const alice = await newAccount(a, "duoa");
  const bob = await newAccount(b, "duob");
  await befriend(a, b, bob);

  await a.goto("/social");
  const mine = a.getByRole("region", { name: "Ton binôme" });
  await mine.getByLabel("Proposer un binôme à un ami").selectOption({ label: `@${bob}` });
  await mine.getByRole("button", { name: "Proposer" }).click();
  await b.goto("/social");
  const theirs = b.getByRole("region", { name: "Ton binôme" });
  await theirs.getByRole("button", { name: "Accepter le binôme" }).click();
  await expect(theirs).toContainText("0 jour de série à deux");
  await expect(theirs.getByRole("link", { name: "Réviser maintenant" })).toHaveAttribute("href", "/focus");
  // Today's challenge for two (D-95): nobody has revised yet.
  await expect(theirs).toContainText("Défi du jour à deux : 25 min chacun");
  await expect(theirs.getByRole("progressbar", { name: "Toi : 0 min sur 25" })).toBeVisible();
  await expect(theirs.getByRole("progressbar", { name: `@${alice} : 0 min sur 25` })).toBeVisible();

  const cheers = theirs.getByRole("group", { name: `Encourager @${alice}` });
  await cheers.getByRole("button", { name: `Envoyer 👏 à @${alice}` }).click();
  await expect(b.getByText(`@${alice} reçoit ton encouragement.`)).toBeVisible();
  await expect(theirs).toContainText(`Envoyé ! @${alice} verra ton 👏.`);
  await expect(cheers.getByRole("button", { name: `Envoyer 🔥 à @${alice}` })).toBeDisabled();
  await b.reload();
  await cheers.getByRole("button", { name: `Envoyer 🔥 à @${alice}` }).click();
  await expect(b.getByText(`Tu as déjà encouragé @${alice} aujourd'hui.`).first()).toBeVisible();

  await a.goto("/social/notifications");
  await expect(a.getByText("t'envoie 👏 pour réviser aujourd'hui.")).toHaveCount(1);

  await a.goto("/focus");
  await chooseFreeTimer(a);
  await a.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(a.getByLabel("Séance en cours")).toBeVisible();
  await b.goto("/social");
  await expect(theirs).toContainText(`@${alice} révise en ce moment.`);
  await theirs.getByRole("button", { name: `@${alice} révise : rejoindre` }).click();
  await expect(b).toHaveURL(/\/focus$/);
  await expect(b.getByLabel("Séance en cours")).toBeVisible();
});
