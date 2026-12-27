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
  // The first group also sits beside the feed, in the fold « Plus » (D-63).
  await a.getByText("Plus : classement, duels, groupes, fiches").click();
  await expect(a.getByRole("region", { name: "Groupe Prépa bac SES" })).toContainText("30 min / 10 h");

  await b.goto("/social?onglet=groupes");
  const theirs = b.getByRole("region", { name: "Groupe Prépa bac SES" });
  await theirs.getByText("Membres et invitations").click();
  await expect(theirs.getByRole("button", { name: "Supprimer le groupe" })).toHaveCount(0);
  b.once("dialog", (d) => void d.accept());
  await theirs.getByRole("button", { name: "Quitter le groupe" }).click();
  await expect(theirs).toHaveCount(0);
});

test("groups: two big choices, an illustrated empty list, and the new group comes in at once", async ({
  page,
}) => {
  await newAccount(page, "grx");
  await page.goto("/social?onglet=groupes");
  const choices = page.getByRole("group", { name: "Groupes" });
  // No group yet: « Créer un groupe » is open, with name ideas and goal choices. Nothing is marked « not built » any more.
  await expect(choices.getByRole("button", { name: "Créer un groupe" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByText("Pas encore disponible")).toHaveCount(0);
  await choices.getByRole("button", { name: "Mes groupes (0)" }).click();
  await expect(page.getByText("Pas encore de groupe")).toBeVisible();
  await page.getByRole("button", { name: "Créer mon premier groupe" }).click();

  await page
    .getByRole("group", { name: "Idées de nom" })
    .getByRole("button", { name: "Révisions maths" })
    .click();
  await expect(page.getByLabel("Nom du groupe")).toHaveValue("Révisions maths");
  // The emoji: 📚 by default, any other of the list, shown in the live preview and on the card.
  const emojis = page.getByRole("group", { name: "Emoji du groupe" });
  await expect(emojis.getByRole("radio", { name: "Livres" })).toBeChecked();
  await emojis.getByText("🚀").click();
  await expect(emojis.getByRole("radio", { name: "Fusée" })).toBeChecked();
  await page.getByText("15 h", { exact: true }).click();
  await expect(page.getByLabel("Objectif commun par semaine (heures)")).toHaveValue("15");
  await page.getByRole("button", { name: "Créer le groupe" }).click();

  await expect(choices.getByRole("button", { name: "Mes groupes (1)" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const group = page.getByRole("region", { name: "Groupe Révisions maths" });
  await expect(group).toContainText("0 min / 15 h");
  await expect(group).toContainText("0 %");
  await expect(group.getByRole("list", { name: "Membres" })).toContainText("Toi");
  await expect(group.locator("[data-group-badge]")).toHaveText("🚀");

  // The owner changes it, or goes back to the default icon.
  await group.getByText("Membres et invitations").click();
  await group.getByRole("group", { name: "Emoji du groupe" }).getByText("🦉").click();
  await group.getByRole("button", { name: "Changer l'emoji" }).click();
  await expect(group.locator("[data-group-badge]")).toHaveText("🦉");
  await expect(group.getByRole("button", { name: "Changer l'emoji" })).toBeDisabled();
});

test("the group discussion: members write, links are refused, the owner deletes, a member reports", async ({
  browser,
}) => {
  const a = await open(browser);
  const b = await open(browser);
  const alice = await newAccount(a, "gca");
  const bob = await newAccount(b, "gcb");
  await befriend(a, b, bob);

  await a.goto("/social?onglet=groupes");
  await a.getByLabel("Nom du groupe").fill("Team maths");
  await a.getByRole("button", { name: "Créer le groupe" }).click();
  const mine = a.getByRole("region", { name: "Groupe Team maths" });
  await mine.getByText("Membres et invitations").click();
  await mine.getByLabel("Inviter un ami").selectOption({ label: `@${bob}` });
  await mine.getByRole("button", { name: "Inviter" }).click();
  await b.goto("/social?onglet=groupes");
  await b.getByRole("button", { name: "Rejoindre le groupe" }).click();

  // Alice opens the empty discussion and writes.
  await mine.getByText("Discussion (0)").click();
  await expect(mine.getByText("Pas encore de message")).toBeVisible();
  await mine.getByLabel("Écrire au groupe Team maths").fill("On révise les dérivées à 18 h ?");
  await mine.getByRole("button", { name: "Envoyer" }).click();
  await expect(mine.getByText("Discussion (1)")).toBeVisible();
  await expect(mine.getByRole("region", { name: "Messages du groupe Team maths" })).toContainText(
    "On révise les dérivées à 18 h ?",
  );

  // Bob reads it with Alice's username, answers; a link is refused before it leaves.
  await b.reload();
  const theirs = b.getByRole("region", { name: "Groupe Team maths" });
  await theirs.getByText("Discussion (1)").click();
  const messages = theirs.getByRole("region", { name: "Messages du groupe Team maths" });
  await expect(messages).toContainText(`@${alice}`);
  await expect(messages).toContainText("On révise les dérivées à 18 h ?");
  await theirs.getByLabel("Écrire au groupe Team maths").fill("regarde discord.gg/abc");
  await theirs.getByRole("button", { name: "Envoyer" }).click();
  await expect(b.getByText("Les liens ne sont pas autorisés dans la discussion.")).toBeVisible();
  await theirs.getByLabel("Écrire au groupe Team maths").fill("Ok pour 18 h !");
  await theirs.getByRole("button", { name: "Envoyer" }).click();
  await expect(messages).toContainText("Ok pour 18 h !");

  // Alice, the owner, deletes Bob's message.
  await a.reload();
  await mine.getByText("Discussion (2)").click();
  await mine.getByRole("button", { name: `Options du message de @${bob}` }).click();
  await a.getByRole("menuitem", { name: "Supprimer" }).click();
  await expect(mine.getByText("Discussion (1)")).toBeVisible();

  // Bob reports Alice's message: it disappears for him at once.
  await b.reload();
  await theirs.getByText("Discussion (1)").click();
  await theirs.getByRole("button", { name: `Options du message de @${alice}` }).click();
  await b.getByRole("menuitem", { name: "Insulte" }).click();
  await expect(theirs.getByText("Discussion (0)")).toBeVisible();
});

test("a challenge between two groups: sent to a friend, accepted with their group, averages per member, stopped", async ({
  browser,
}) => {
  const a = await open(browser);
  const b = await open(browser);
  const alice = await newAccount(a, "gda");
  const bob = await newAccount(b, "gdb");
  await befriend(a, b, bob);

  for (const [page, name] of [
    [a, "Les tigres"],
    [b, "Les vautours"],
  ] as const) {
    await page.goto("/social?onglet=groupes");
    await page.getByLabel("Nom du groupe").fill(name);
    await page.getByRole("button", { name: "Créer le groupe" }).click();
    await expect(page.getByRole("region", { name: `Groupe ${name}` })).toBeVisible();
  }

  // Alice, who owns « Les tigres », challenges Bob.
  const tigers = a.getByRole("region", { name: "Groupe Les tigres" });
  await tigers.getByLabel("Défier le groupe d'un ami").selectOption({ label: `@${bob}` });
  await tigers.getByRole("button", { name: "Lancer le défi" }).click();
  await expect(tigers.getByText("Défi envoyé : ton ami a 48 h pour répondre")).toBeVisible();

  // Bob follows the notification and accepts with « Les vautours ».
  await b.goto("/social/notifications");
  await b.getByRole("link", { name: /défie un de tes groupes/ }).click();
  await expect(b).toHaveURL(/onglet=groupes/);
  const invites = b.getByRole("region", { name: "Défis reçus (1)" });
  await expect(invites).toContainText(`@${alice} défie un de tes groupes avec 📚 Les tigres (1 membre)`);
  await expect(invites.getByLabel("Répondre avec")).toHaveValue(/.+/);
  await invites.getByRole("button", { name: "Accepter le défi" }).click();
  const vultures = b.getByRole("region", { name: "Groupe Les vautours" });
  await expect(vultures).toContainText("Contre 📚 Les tigres · 1 membre · Fin dans 7 j");

  // Bob publishes 30 minutes: his group leads, on both sides.
  await publishSession(b, bob);
  await b.goto("/social?onglet=groupes");
  await expect(vultures.getByRole("status")).toHaveText("Votre groupe mène");
  await a.reload();
  await expect(tigers).toContainText("Contre 📚 Les vautours");
  await expect(tigers.getByText("30 min par membre")).toBeVisible();
  await expect(tigers.getByRole("status")).toHaveText("L'autre groupe mène");

  // Alice stops it for both groups.
  a.once("dialog", (d) => void d.accept());
  await tigers.getByRole("button", { name: "Arrêter le défi" }).click();
  await expect(tigers.getByRole("button", { name: "Lancer le défi" })).toBeVisible();
});
