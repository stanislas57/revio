import { pickSubject } from "./support/notes";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend } from "./support/social";

// Shared sheets. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const open = async (browser: Browser): Promise<Page> =>
  (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();

test("a shared sheet appears in the feed; reviewing it earns XP, once and not too fast", async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const a = await open(browser);
  const b = await open(browser);
  await newAccount(a, "sha");
  const bob = await newAccount(b, "shb");
  await befriend(a, b, bob);

  await a.goto("/social/fiches");
  await a.getByLabel("Titre").fill("Les fonctions dérivées");
  // The coloured subject dropdown (D-105); « Autre » opens a field to type a subject that is not in the list (D-94).
  await pickSubject(a, "Matière (facultatif, visible par tes amis)", "Maths");
  await expect(a.getByLabel(/^Matière/)).toContainText("Maths");
  await pickSubject(a, "Matière (facultatif, visible par tes amis)", "Autre (à écrire)");
  await a.getByLabel("Nom de la matière").fill("Maths");
  for (let i = 1; i <= 5; i++) {
    if (i > 1) await a.getByRole("button", { name: "Ajouter une carte" }).click();
    await a.getByLabel(`Question de la carte ${i}`).fill(`Question ${i}`);
    await a.getByLabel(`Réponse de la carte ${i}`).fill(`Réponse ${i}`);
  }
  await a.getByRole("button", { name: "Partager la fiche" }).click();
  await expect(a).toHaveURL(/\/social\/fiches\/[0-9a-f-]{36}$/);
  await expect(a.getByRole("heading", { name: "Les fonctions dérivées" })).toBeVisible();

  await b.goto("/social");
  const post = b.getByRole("article");
  await expect(post).toContainText("a partagé une fiche");
  await expect(post).toContainText("Maths · 5 cartes");
  await expect(post).toContainText("+40 XP si révisée");
  await post.getByRole("button", { name: "Réagir : cœur (0)" }).click();
  await expect(post.getByRole("button", { name: "Réagir : cœur (1)" })).toBeVisible();
  await post.getByRole("link", { name: "Réviser la fiche" }).click();

  const goThrough = async () => {
    const review = b.getByRole("region", { name: "Révision" });
    for (let i = 1; i <= 5; i++) {
      await expect(review).toContainText(`Question ${i}`);
      await review.getByRole("button", { name: "Voir la réponse" }).click();
      await expect(review).toContainText(`Réponse ${i}`);
      if (i < 5) await review.getByRole("button", { name: "Carte suivante" }).click();
    }
    return review.getByRole("button", { name: "Terminer la révision" });
  };

  await b.getByRole("button", { name: "Commencer la révision" }).click();
  const finish = await goThrough();
  // Five cards need 15 seconds: the database refuses a faster pass.
  await finish.click();
  await expect(b.getByText("C'est allé très vite")).toBeVisible();
  await b.waitForTimeout(15_500);
  await finish.click();
  await expect(b.getByRole("status").filter({ hasText: "+40 XP" })).toBeVisible();

  await b.goto("/social");
  await expect(post).toContainText("révisée par 1 ami");
  await expect(post).not.toContainText("+40 XP si révisée");
  await b.getByText("Plus : classement, duels, groupes, fiches").click();
  await expect(b.getByRole("region", { name: "Ligue Bronze" })).toContainText("40 XP");
});
