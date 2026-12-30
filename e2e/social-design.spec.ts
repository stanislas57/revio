import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { chooseFreeTimer } from "./support/focus";

// The Social page in the design of the app: live friends, feed, ranking. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

test("a friend studying, then a feed post and the week's ranking beside it", async ({ browser }) => {
  const a = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const b = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const alice = await newAccount(a, "soca");
  const bob = await newAccount(b, "socb");

  // Alice asks Bob, Bob accepts.
  await a.goto("/social");
  await a.getByLabel("Pseudo de ton ami").fill(bob);
  await a.getByRole("button", { name: "Rechercher" }).click();
  await a.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(a.getByRole("button", { name: "Ajouter", exact: true })).toHaveCount(0);
  await b.goto("/social");
  await b.getByRole("button", { name: "Accepter" }).click();
  await expect(b.getByText("Vous êtes amis !")).toBeVisible();

  // Alice studies: Bob sees a card « En révision maintenant ».
  await a.goto("/focus");
  await chooseFreeTimer(a);
  await a.getByRole("button", { name: /^Lancer (?!ma soirée)/ }).click();
  await expect(a.getByLabel("Séance en cours")).toBeVisible();
  await b.goto("/social");
  const live = b.getByRole("region", { name: "En révision maintenant" });
  await expect(live).toBeVisible();
  await expect(live.getByText("1 ami révise en ce moment")).toBeVisible();
  await expect(live.getByText(`@${alice}`)).toBeVisible();

  // Alice finishes a long session: a post with its duration and XP, and the ranking beside it.
  const shift = await fetch(`${FAKE_URL}/__test/advance-clock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ minutes: 30, username: alice }),
  });
  expect(shift.ok).toBe(true);
  await a.getByRole("button", { name: "Terminer" }).first().click();
  await expect(a).toHaveURL(/\/focus\/seance\//);
  await b.goto("/social");
  const post = b.getByRole("article");
  await expect(post).toContainText("a terminé 30 min");
  await expect(post).toContainText("+80 XP");
  await expect(b.getByRole("region", { name: "En révision maintenant" })).toHaveCount(0);

  await b.getByText("Plus : classement, duels, groupes, fiches").click();
  const board = b.getByRole("region", { name: "Ligue Bronze" });
  await expect(board).toContainText(/Fin dans \d j|Dernier jour/);
  await expect(board.getByRole("listitem").first()).toContainText(`@${alice}`);
  await expect(board.getByRole("listitem").first()).toContainText("80 XP");
  await expect(board.getByText("Toi", { exact: true })).toBeVisible();
  await board.getByRole("link", { name: /Voir tout le classement/ }).click();
  await expect(b).toHaveURL(/\/social\/classement$/);
});

test("with no friend, the page opens on a phone, explains what to do and does not scroll sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await newAccount(page, "socsolo");
  await page.goto("/social");
  await expect(page.getByRole("heading", { name: "Mes amis", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Révise avec un ami" })).toBeVisible();
  // The feed stays in view, empty; the tabs and « Plus » wait for the first friend (D-135).
  await expect(page.getByRole("region", { name: "Fil d'activité" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Affichage" })).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("the tabs: Amis is the page, Groupes opens; the header search finds a friend", async ({ browser }) => {
  const a = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const b = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await newAccount(a, "tbsa");
  const bob = await newAccount(b, "tbsb");

  // With no friend yet, the groups are still at their address, with the tabs.
  await a.goto("/social?onglet=groupes");
  const tabs = a.getByRole("navigation", { name: "Affichage" });
  await expect(tabs.getByRole("link", { name: "Groupes" })).toHaveAttribute("aria-current", "page");
  await expect(a.getByRole("heading", { name: "Créer un groupe" })).toBeVisible();

  // The header search, back with the tabs, leads to « Ajouter un ami », with the answer already there.
  await a.getByRole("search").getByLabel("Rechercher un ami").fill(bob.slice(0, 8));
  await a.getByRole("button", { name: "Lancer la recherche" }).click();
  await expect(a).toHaveURL(/q=/);
  await expect(a.getByRole("button", { name: "Ajouter", exact: true })).toBeVisible();
  await expect(a.getByText(`@${bob}`).first()).toBeVisible();
});
