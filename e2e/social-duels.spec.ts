import { expect, test, type Browser, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend } from "./support/social";

// Express duel. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const open = async (browser: Browser): Promise<Page> =>
  (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();

/** Answers the 5 questions: the card « Question N » expects « Réponse N ». `miss` answers that many wrong. */
async function play(page: Page, miss: number) {
  const area = page.getByRole("region", { name: "Question du duel" });
  for (let step = 1; step <= 5; step++) {
    await expect(area).toContainText(`Question ${step} / 5`);
    const text = await area.locator("p").nth(1).innerText();
    const right = text.replace("Question", "Réponse");
    const choices = area.getByRole("listitem").getByRole("button");
    await expect(choices).toHaveCount(4);
    const wrong = (await choices.allInnerTexts()).find((c) => c !== right)!;
    await area.getByRole("button", { name: step <= miss ? wrong : right, exact: true }).click();
    await expect(area.getByRole("status")).toHaveText(step <= miss ? "Raté." : "Bonne réponse !");
    await area.getByRole("button", { name: step === 5 ? "Voir le résultat" : "Question suivante" }).click();
  }
}

test("challenge a friend, both play, the winner is shown, then a rematch", async ({ browser }) => {
  test.setTimeout(90_000);
  const a = await open(browser);
  const b = await open(browser);
  const alice = await newAccount(a, "dua");
  const bob = await newAccount(b, "dub");
  await befriend(a, b, bob);

  await a.goto("/social/fiches");
  await a.getByLabel("Titre").fill("Histoire");
  for (let i = 1; i <= 5; i++) {
    if (i > 1) await a.getByRole("button", { name: "Ajouter une carte" }).click();
    await a.getByLabel(`Question de la carte ${i}`).fill(`Question ${i}`);
    await a.getByLabel(`Réponse de la carte ${i}`).fill(`Réponse ${i}`);
  }
  await a.getByRole("button", { name: "Partager la fiche" }).click();
  await expect(a).toHaveURL(/\/social\/fiches\/[0-9a-f-]{36}$/);

  await a.goto("/social/duels");
  await a.getByLabel("Ton adversaire").selectOption({ label: `@${bob}` });
  await a.getByLabel("La fiche des questions").selectOption({ label: "Histoire (toi)" });
  await a.getByRole("button", { name: "Lancer le duel" }).click();
  await expect(a).toHaveURL(/\/social\/duels\/[0-9a-f-]{36}$/);
  await play(a, 0);
  await expect(a.getByText(`En attente de @${bob}`)).toBeVisible();

  await b.goto("/social");
  await b.getByText("Plus : classement, duels, groupes, fiches").click();
  const card = b.getByRole("region", { name: `Duel avec @${alice} · Histoire` });
  await expect(card).toContainText(`@${alice} te défie`);
  // The duel is an arena: the fighters slide in, unless the person asked for reduced motion (then nothing moves).
  await expect(card.getByTestId("duel-arena")).toBeVisible();
  const animation = () => card.locator(".duel-left").evaluate((el) => getComputedStyle(el).animationName);
  expect(await animation()).toBe("duel-in-left");
  await b.emulateMedia({ reducedMotion: "reduce" });
  expect(await animation()).toBe("none");
  await b.emulateMedia({ reducedMotion: "no-preference" });
  await card.getByRole("link", { name: "Jouer" }).click();
  await play(b, 1);
  await expect(b.getByText(`@${alice} t'a battu·e`)).toBeVisible();
  await expect(b.getByText("5/5")).toBeVisible();
  await expect(b.getByText("4/5")).toBeVisible();

  await b.getByRole("button", { name: "Prendre ma revanche" }).click();
  await expect(b.getByRole("region", { name: "Question du duel" })).toContainText("Question 1 / 5");
});
