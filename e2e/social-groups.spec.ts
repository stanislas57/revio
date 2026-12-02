import { expect, test, type Browser, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend, publishSession } from "./support/social";

// Study groups. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const open = async (browser: Browser): Promise<Page> =>
  (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();

test("create a group, invite a friend, add up the week, leave", async ({ browser }) => {
  const a = await open(browser);
  const b = await open(browser);
  const alice = await newAccount(a, "gra");
  const bob = await newAccount(b, "grb");
  await befriend(a, b, bob);

  await a.goto("/social?onglet=groupes");
  await a.getByLabel("Nom du groupe").fill("Prépa bac SES");
  await a.getByRole("button", { name: "Créer le groupe" }).click();
  const group = a.getByRole("region", { name: "Groupe Prépa bac SES" });
  await expect(group).toContainText("0 min / 10 h");
  await group.getByText("Membres et invitations").click();
  await group.getByLabel("Inviter un ami").selectOption({ label: `@${bob}` });
  await group.getByRole("button", { name: "Inviter" }).click();
  await expect(group.getByText("invitation envoyée")).toBeVisible();

  await b.goto("/social/notifications");
  await b.getByRole("link", { name: /invité·e dans un groupe/ }).click();
  await expect(b).toHaveURL(/onglet=groupes/);
  await expect(b.getByText(`@${alice} t'invite dans`)).toBeVisible();
  await b.getByRole("button", { name: "Rejoindre le groupe" }).click();
  await expect(b.getByRole("region", { name: "Groupe Prépa bac SES" })).toBeVisible();

  await publishSession(b, bob);
  await a.goto("/social");
  // The first group also sits beside the feed, in the fold « Plus » (D-60).
  await a.getByText("Plus : groupes, binôme, fiches").click();
  await expect(a.getByRole("region", { name: "Groupe Prépa bac SES" })).toContainText("30 min / 10 h");

  await b.goto("/social?onglet=groupes");
  const theirs = b.getByRole("region", { name: "Groupe Prépa bac SES" });
  await theirs.getByText("Membres et invitations").click();
  await expect(theirs.getByRole("button", { name: "Supprimer le groupe" })).toHaveCount(0);
  b.once("dialog", (d) => void d.accept());
  await theirs.getByRole("button", { name: "Quitter le groupe" }).click();
  await expect(theirs).toHaveCount(0);
});
