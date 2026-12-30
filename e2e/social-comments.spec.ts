import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend, publishSession } from "./support/social";

// Reactions, comments and their safeguards. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const open = async (browser: import("@playwright/test").Browser): Promise<Page> =>
  (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();

test("a friend reacts and comments; the author is told, deletes, and can block", async ({ browser }) => {
  const a = await open(browser);
  const b = await open(browser);
  const alice = await newAccount(a, "coma");
  const bob = await newAccount(b, "comb");
  await befriend(a, b, bob);
  await publishSession(a, alice);

  await b.goto("/social");
  const post = b.getByRole("article");
  await post.getByRole("button", { name: "Réagir : cœur (0)" }).click();
  await expect(post.getByRole("button", { name: "Réagir : cœur (1)" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await post.getByRole("button", { name: "Réagir : éclair (0)" }).click();
  await expect(post.getByRole("button", { name: "Réagir : éclair (1)" })).toBeVisible();
  // The bravo keeps its own count.
  await expect(post.getByRole("button", { name: /Bravo/ })).toContainText("· 0");

  await post.getByRole("button", { name: "Commentaires (0)" }).click();
  await post.getByLabel("Écrire un commentaire").fill("viens sur discord.gg/abc");
  await post.getByRole("button", { name: "Envoyer" }).click();
  await expect(b.getByText("Les liens ne sont pas autorisés dans les commentaires.")).toBeVisible();
  await post.getByLabel("Écrire un commentaire").fill("Belle séance !");
  await post.getByRole("button", { name: "Envoyer" }).click();
  await expect(post.getByRole("list", { name: "Commentaires" })).toContainText("Belle séance !");

  await a.goto("/social/notifications");
  await expect(a.getByText("a commenté une de tes séances.")).toHaveCount(1);
  await expect(a.getByText("Belle séance !")).toHaveCount(0);

  await a.goto("/social");
  const mine = a.getByRole("article");
  await mine.getByRole("button", { name: "Commentaires (1)" }).click();
  await mine.getByRole("button", { name: `Options du commentaire de @${bob}` }).click();
  await a.getByRole("menuitem", { name: "Supprimer" }).click();
  await expect(mine.getByRole("button", { name: "Commentaires (0)" })).toBeVisible();

  // Bob writes again; Alice blocks him from the comment menu.
  await b.reload();
  await post.getByRole("button", { name: "Commentaires (0)" }).click();
  await post.getByLabel("Écrire un commentaire").fill("Encore moi");
  await post.getByRole("button", { name: "Envoyer" }).click();
  await expect(post.getByRole("list", { name: "Commentaires" })).toContainText("Encore moi");
  await a.reload();
  await mine.getByRole("button", { name: "Commentaires (1)" }).click();
  await mine.getByRole("button", { name: `Options du commentaire de @${bob}` }).click();
  a.once("dialog", (d) => void d.accept());
  await a.getByRole("menuitem", { name: `Bloquer @${bob}` }).click();
  await expect(a.getByRole("heading", { name: "Révise avec un ami" })).toBeVisible();
  await expect(a.getByText("Personnes bloquées (1)")).toBeVisible();
  await b.reload();
  await expect(b.getByRole("article")).toHaveCount(0);

  // Bob cannot ask again; the sentence does not say why.
  await b.getByLabel("Pseudo de ton ami").fill(alice);
  await b.getByRole("button", { name: "Rechercher" }).click();
  await b.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(b.getByText("Impossible d'envoyer une demande à cette personne.")).toBeVisible();

  await a.getByText("Personnes bloquées (1)").click();
  await a.getByRole("button", { name: "Débloquer" }).click();
  await expect(a.getByText("Personnes bloquées (1)")).toHaveCount(0);
});

test("a reported comment disappears for the person who reported it", async ({ browser }) => {
  const a = await open(browser);
  const b = await open(browser);
  const alice = await newAccount(a, "repa");
  const bob = await newAccount(b, "repb");
  await befriend(a, b, bob);
  await publishSession(a, alice);

  await b.goto("/social");
  const post = b.getByRole("article");
  await post.getByRole("button", { name: "Commentaires (0)" }).click();
  await post.getByLabel("Écrire un commentaire").fill("Un message déplacé");
  await post.getByRole("button", { name: "Envoyer" }).click();
  await expect(post.getByRole("list", { name: "Commentaires" })).toBeVisible();

  await a.goto("/social");
  const mine = a.getByRole("article");
  await mine.getByRole("button", { name: "Commentaires (1)" }).click();
  await mine.getByRole("button", { name: `Options du commentaire de @${bob}` }).click();
  await a.getByRole("menuitem", { name: "Insulte" }).click();
  await expect(mine.getByRole("button", { name: "Commentaires (0)" })).toBeVisible();
  // Its author still sees it: one report is not enough to hide it for others.
  await b.reload();
  await expect(post.getByRole("button", { name: "Commentaires (1)" })).toBeVisible();
});
