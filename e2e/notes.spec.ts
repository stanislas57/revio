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

test("Mes notes: the average, the two tiles and the way to the other pages", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await accountWithNotes(page);
  await page.goto("/notes");

  await expect(page.getByRole("heading", { name: "Mes notes" })).toBeVisible();
  const average = page.getByRole("region", { name: "Ma moyenne générale" });
  await expect(average).toContainText("13,8");
  await expect(average).toContainText("Mention Bien à 0,2 pt");
  await expect(average).toContainText("Convention Revio");
  // The two tiles of the phone, on a computer too (D-74): no « À réviser en priorité », no period switch.
  const hub = page.getByRole("list", { name: "Mes notes" });
  await expect(hub.getByRole("link")).toHaveCount(2);
  await expect(hub.getByRole("link", { name: /Matières et notes 4 matières/ })).toBeVisible();
  await expect(hub.getByRole("link", { name: /Examens à venir Dans 2 jours/ })).toBeVisible();
  await expect(page.getByText("À réviser en priorité")).toHaveCount(0);
  await expect(page.getByText("Trimestre 1")).toHaveCount(0);
  await expect(page.getByText(/convention Revio/).first()).toBeVisible();

  // The links lead to the sub-pages.
  const more = page.getByRole("navigation", { name: "Aller plus loin" });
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

for (const width of [390, 1440]) {
  test(`${width} px: the « Matières et notes » tile lists every subject`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await accountWithNotes(page);
    await page.goto("/notes");
    await page.getByRole("link", { name: /Matières et notes/ }).click();
    await expect(page).toHaveURL(/\/notes\/matieres$/);
    await expect(page.getByText("convention de calcul Revio").first()).toBeVisible();
    await expect(page.getByRole("list", { name: "Mes matières" }).getByRole("listitem")).toHaveCount(4);
    // The goal badge of the banner leads to the goal.
    await page.goto("/notes");
    await page.getByRole("link", { name: "Modifier mon objectif" }).click();
    await expect(page).toHaveURL(/\/notes#target$/);
  });
}

test("Importer and Ajouter: one panel at a time, switching keeps what was typed", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await newAccount(page, "panels");
  await page.goto("/notes/importer#importer");
  const choices = page.getByRole("group", { name: "Que veux-tu faire ?" });
  await expect(page.getByRole("heading", { name: "Importer un relevé" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ajouter une matière" })).toBeHidden();
  await expect(page.getByRole("button", { name: /Envoyer depuis mon téléphone/ })).toHaveCount(0);

  await choices.getByRole("button", { name: "Ajouter une matière" }).click();
  await expect(page).toHaveURL(/#ajouter-matiere$/);
  await expect(page.getByRole("heading", { name: "Ajouter une matière" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Importer un relevé" })).toBeHidden();
  await page.getByLabel("Nom de la matière").fill("Physique");

  await choices.getByRole("button", { name: "Importer un relevé" }).click();
  await expect(page.getByRole("heading", { name: "Importer un relevé" })).toBeVisible();
  await expect(page.getByLabel("Nom de la matière")).toBeHidden();
  await choices.getByRole("button", { name: "Ajouter une matière" }).click();
  await expect(page.getByLabel("Nom de la matière")).toHaveValue("Physique");
  await expect(choices.getByRole("button", { name: "Ajouter une matière" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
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
  // The two tiles of the tools are still there, at least 44 px high.
  const tiles = page.getByRole("list", { name: "Mes notes" }).getByRole("link");
  await expect(tiles).toHaveCount(2);
  const small = await tiles.evaluateAll(
    (els) => els.filter((e) => e.getBoundingClientRect().height < 44).length,
  );
  expect(small).toBe(0);
  await tiles.filter({ hasText: "Matières et notes" }).click();
  await expect(page).toHaveURL(/\/notes\/matieres$/);
  await expect(page.getByRole("heading", { name: "Matières et notes" }).first()).toBeVisible();
});

test("variant B: the goal gives each subject a grade to aim for, and « Et si j'avais… » moves the averages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await accountWithNotes(page);
  await page.goto("/notes");
  const tiles = page.getByRole("list", { name: "Mes matières" }).getByRole("link");
  await expect(tiles).toHaveCount(4);
  await expect(tiles.filter({ hasText: "Maths" })).toContainText("14,5");

  // A goal of 15: Maths 14,5 → (43,5 + x) / 4 = 15 → vise 16,5; SVT 15,75 reached; Philosophie 11 too far for one grade.
  await page.getByText("Mon objectif de moyenne").click();
  await page.getByLabel("Objectif de moyenne (/20)").fill("15");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(tiles.filter({ hasText: "Maths" })).toContainText("vise 16,5");
  await expect(tiles.filter({ hasText: "SVT" })).toContainText("objectif atteint");
  await expect(tiles.filter({ hasText: "Philosophie" })).toContainText("objectif loin");
  await expect(page.getByRole("region", { name: "Ma moyenne générale" })).toContainText(
    "Il te manque 1,2 pt",
  );

  // Et si j'avais 16,5 en Maths: Maths 15, overall (60 + 80) / 10 = 14, so +0,2.
  const whatIf = page.getByRole("region", { name: "Et si j'avais…" });
  await whatIf.getByRole("radio", { name: "Maths" }).click();
  await whatIf.getByLabel(/Ma prochaine note en Maths/).fill("16.5");
  await expect(whatIf.getByText("Moyenne générale").locator("..")).toContainText("14,0(+0,2)");
  await expect(whatIf.getByText("En Maths", { exact: true }).locator("..")).toContainText("15,0");
  // Nothing was saved.
  await page.reload();
  await expect(tiles.filter({ hasText: "Maths" })).toContainText("14,5");

  // Each tile opens its subject.
  await tiles.filter({ hasText: "SVT" }).click();
  await expect(page).toHaveURL(/\/notes\/matieres\/[0-9a-f-]+$/);
});

test("variant B: the first visit sets the goal, adds the subjects and shows the forest", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "first");
  await page.goto("/notes");
  const visit = page.getByRole("region", { name: "Quelle moyenne vises-tu ?" });
  await visit.getByRole("radio", { name: "14" }).click();
  await visit.getByRole("button", { name: "Continuer" }).click();

  const subjects = page.getByRole("region", { name: "Quelles matières as-tu ?" });
  await subjects.getByRole("button", { name: "Mathématiques" }).click();
  await subjects.getByRole("button", { name: "Anglais" }).click();
  await expect(subjects.getByRole("button", { name: "Mathématiques" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await subjects.getByRole("button", { name: "Ajouter 2 matières" }).click();

  const forest = page.getByRole("region", { name: "Révise, et ta forêt pousse" });
  await expect(forest.getByRole("list", { name: "Les arbres de la forêt" })).toContainText("dès 25 min");
  await expect(forest.getByRole("link", { name: "Lancer ma première séance" })).toHaveAttribute(
    "href",
    "/focus",
  );
  await forest.getByRole("button", { name: "Voir mes notes" }).click();

  await expect(page.getByRole("list", { name: "Mes matières" }).getByRole("link")).toHaveCount(2);
  await expect(page.getByRole("region", { name: "Ma moyenne générale" })).toContainText("14,0");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});
