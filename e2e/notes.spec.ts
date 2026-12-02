import { expect, test, type Page } from "@playwright/test";
import { parisDatePlus } from "./support/dates";
import { newAccount } from "./support/new-account";

// The Notes category: « Mes notes » and its sub-pages. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";
const KEY = "local-fake-key";

async function api(
  path: string,
  init: { method?: string; token?: string; body?: unknown; prefer?: string } = {},
) {
  const res = await fetch(`${FAKE_URL}${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: KEY,
      "content-type": "application/json",
      ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
      ...(init.prefer ? { prefer: init.prefer } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${path} → ${res.status} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

/** A signed-in account with four subjects (overall average 13,80 on 20) and two exams. */
async function accountWithNotes(page: Page) {
  const email = `notes-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
  const password = "Test-Orbite-2026!";
  const up = await api("/auth/v1/signup", { method: "POST", body: { email, password } });
  const token = up.access_token as string;
  await api(`/rest/v1/profiles?id=eq.${up.user.id}`, {
    method: "PATCH",
    token,
    body: { username: `nt_${Math.random().toString(36).slice(2, 10)}` },
  });
  await api("/rest/v1/user_education?on_conflict=user_id", {
    method: "POST",
    token,
    body: { onboarding_done: true },
    prefer: "resolution=merge-duplicates",
  });
  const subjects = await api("/rest/v1/subjects?select=id,name", {
    method: "POST",
    token,
    prefer: "return=representation",
    body: [
      { name: "Maths", coefficient: 4 },
      { name: "Philosophie", coefficient: 2 },
      { name: "SVT", coefficient: 2 },
      { name: "Histoire-Géo", coefficient: 2 },
    ],
  });
  const id = Object.fromEntries((subjects as { id: string; name: string }[]).map((s) => [s.name, s.id]));
  const grade = (subject: string, value: number) => ({
    subject_id: id[subject],
    value,
    max_value: 20,
    coefficient: 1,
    kind: "continuous",
    graded_on: "2026-11-10",
  });
  await api("/rest/v1/grades", {
    method: "POST",
    token,
    body: [
      grade("Maths", 12),
      grade("Maths", 15),
      grade("Maths", 16.5),
      grade("Philosophie", 9),
      grade("Philosophie", 13),
      grade("SVT", 16),
      grade("SVT", 15.5),
      grade("Histoire-Géo", 14),
      grade("Histoire-Géo", 12.5),
    ],
  });
  await api("/rest/v1/exams", {
    method: "POST",
    token,
    body: [
      { title: "DS de Maths", exam_on: parisDatePlus(2), subject_id: id.Maths },
      { title: "Contrôle de SVT", exam_on: parisDatePlus(12), subject_id: id.SVT },
    ],
  });
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page
    .getByRole("button", { name: /Se connecter/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/accueil/);
}

test("Mes notes: the average, the next exam and the way to the other pages", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await accountWithNotes(page);
  await page.goto("/notes");

  await expect(page.getByRole("heading", { name: "Mes notes" })).toBeVisible();
  const average = page.getByRole("group", { name: "Moyenne générale" });
  await expect(average).toContainText("13,8");
  await expect(average).toContainText("Mention Bien à 0,2 pt");
  const exam = page.getByRole("group", { name: "Prochain examen" });
  await expect(exam).toContainText("DS de Maths");
  await expect(exam).toContainText("Dans 2 jours");

  // Four subjects, one row each; the averages are Revio's convention, and it says so.
  await expect(
    page.getByRole("region", { name: "Matières et notes" }).locator("ul > li strong"),
  ).toContainText(["Maths", "Philosophie", "SVT", "Histoire-Géo"]);
  await expect(page.getByText(/convention Revio/).first()).toBeVisible();

  // The links lead to the sub-pages.
  const more = page.getByRole("group", { name: "Aller plus loin" });
  await more.getByRole("link", { name: "Quelle note viser ?" }).click();
  await expect(page).toHaveURL(/\/notes\/simulateur$/);
  await page.getByRole("link", { name: "Mes notes", exact: true }).first().click();
  await expect(page).toHaveURL(/\/notes$/);
  await more.getByRole("link", { name: /Répartir mon temps/ }).click();
  await expect(page).toHaveURL(/\/notes\/temps$/);
  await expect(page.getByRole("heading", { name: "Répartir mon temps" })).toBeVisible();
  await page.goto("/notes");
  await page.getByRole("link", { name: "Importer un relevé" }).click();
  await expect(page).toHaveURL(/\/notes\/importer#importer$/);
  await expect(page.getByRole("heading", { name: "Importer ou ajouter des matières" })).toBeVisible();
});

test("Mes notes on a computer: big subject cards side by side, « À réviser en priorité » right under them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await accountWithNotes(page);
  await page.goto("/notes");

  const subjects = page.getByRole("region", { name: "Matières et notes" });
  // The card is the list item (the link of the name is stretched over it). Three subjects at once (D-64).
  const cards = subjects.getByRole("list", { name: "Mes matières" }).getByRole("listitem");
  await expect(cards).toHaveCount(3);
  const maths = await cards.nth(0).boundingBox();
  const philo = await cards.nth(1).boundingBox();
  const svt = await cards.nth(2).boundingBox();
  // Two subjects on the same line, the next one on the line below; each card is big.
  expect(Math.abs(maths!.y - philo!.y)).toBeLessThan(2);
  expect(philo!.x).toBeGreaterThan(maths!.x + maths!.width - 1);
  expect(svt!.y).toBeGreaterThan(maths!.y + maths!.height);
  expect(maths!.height).toBeGreaterThan(180);
  expect(maths!.width).toBeGreaterThan(400);

  // « À réviser en priorité » comes right under the subjects, then the exams.
  const subjectsBox = (await subjects.boundingBox())!;
  const priorities = page.getByRole("region", { name: "À réviser en priorité" });
  const prioBox = (await priorities.boundingBox())!;
  expect(prioBox.y).toBeGreaterThanOrEqual(subjectsBox.y + subjectsBox.height - 1);
  const exams = (await page.getByRole("region", { name: /Examens à venir/ }).boundingBox())!;
  expect(exams.y).toBeGreaterThanOrEqual(prioBox.y + prioBox.height - 1);
});

test("Accueil: the notes card shows the average and leads to Notes", async ({ page }) => {
  await accountWithNotes(page);
  await page.goto("/accueil");
  // The notes themselves moved to Notes: none of their forms is left on the home page.
  await expect(page.getByLabel("Objectif de moyenne (/20)")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Enregistrer la matière" })).toHaveCount(0);
  const card = page.getByRole("link", { name: "Voir mes notes" });
  await expect(card).toBeVisible();
  await expect(page.locator("main")).toContainText("13,80");
  await card.click();
  await expect(page).toHaveURL(/\/notes$/);
});

test("with no subject yet, the simulator and the time split say what to do first", async ({ page }) => {
  await newAccount(page, "empty");
  for (const [path, title] of [
    ["/notes/simulateur", "Simulateur & scénarios"],
    ["/notes/temps", "Répartir mon temps"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByText("Il faut au moins une matière")).toBeVisible();
    await page.getByRole("link", { name: "Ajouter ma première matière" }).click();
    await expect(page).toHaveURL(/\/notes\/importer#ajouter-matiere$/);
  }
});

test("mobile: the Notes tab, no horizontal scroll, 44 px targets", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await accountWithNotes(page);
  await page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("link", { name: "Notes" })
    .click();
  await expect(page).toHaveURL(/\/notes$/);
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" }).locator('a[aria-current="page"]'),
  ).toHaveText("Notes");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
  // On a phone the page is the average, one big button and three tiles (the web page shows them all at once).
  const tiles = page.getByRole("list", { name: "Mes notes" }).getByRole("link");
  await expect(tiles).toHaveCount(3);
  const small = await tiles.evaluateAll(
    (els) => els.filter((e) => e.getBoundingClientRect().height < 44).length,
  );
  expect(small).toBe(0);
  await tiles.filter({ hasText: "Matières et notes" }).click();
  await expect(page).toHaveURL(/\/notes\/matieres$/);
  await expect(page.getByRole("heading", { name: "Matières et notes" }).first()).toBeVisible();
});
