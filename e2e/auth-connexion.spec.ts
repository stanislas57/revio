import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";

// /connexion: password policy on sign-up, sign-in / wrong password, and the founders' account directory.
// Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";
const STRONG = "Test-Orbite-2026!";

test("sign-up refuses a weak password, then signs in and out with a strong one", async ({ page }) => {
  const email = `auth-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
  await page.goto("/connexion");
  await page.getByRole("button", { name: /Inscris-toi/ }).click();
  await page.getByLabel("E-mail").fill(email);

  const submit = page.getByRole("button", { name: "Créer mon compte" });
  await page.getByLabel("Mot de passe").fill("motdepasse1");
  await expect(submit).toBeDisabled();
  await expect(page.getByText("Une lettre majuscule")).toBeVisible();

  await page.getByLabel("Mot de passe").fill("Azerty-Kiwi-2026");
  await expect(page.getByText(/Évite les mots de passe courants/)).toBeVisible();
  await expect(submit).toBeDisabled();

  await page.getByLabel("Mot de passe").fill(STRONG);
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByRole("heading", { name: "Choisis ton pseudo" })).toBeVisible();

  // Sign out, wrong password, then the right one.
  await page.context().clearCookies();
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Mot de passe").fill("Mauvais-Mot-2026!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText(/E-mail ou mot de passe incorrect/)).toBeVisible();

  await page.getByLabel("Mot de passe").fill(STRONG);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/accueil/);
});

test("the account directory is hidden from users and shown to admins", async ({ page }) => {
  const username = await newAccount(page, "dir");

  // notFound() after the layout has streamed keeps HTTP 200: check the page instead.
  await page.goto("/admin/comptes");
  await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Répertoire des comptes" })).toHaveCount(0);

  const res = await fetch(`${FAKE_URL}/__test/make-admin`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username }),
  });
  expect(res.ok).toBe(true);

  await page.goto("/admin/comptes");
  await expect(page.getByRole("heading", { name: "Répertoire des comptes" })).toBeVisible();
  await page.getByLabel("Rechercher").fill(username);
  const row = page.getByRole("row").filter({ hasText: `@${username}` });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Admin");
  await expect(page.getByText(/mots de passe ne sont jamais visibles/)).toBeVisible();
});

test("the admin console counts page views and lists users with their level", async ({ page }) => {
  const member = await newAccount(page, "vue");
  // The member opens a few pages: each one is recorded by the tracker.
  await page.goto("/notes");
  await page.goto("/focus");

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Vue d'ensemble" })).toHaveCount(0);

  const res = await fetch(`${FAKE_URL}/__test/make-admin`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: member }),
  });
  expect(res.ok).toBe(true);

  await page.goto("/admin/audience?jours=7");
  await expect(page.getByRole("heading", { name: "Audience" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "/notes", exact: true })).toHaveCount(1);

  await page.goto("/admin/utilisateurs");
  await page.getByLabel("Rechercher").fill(member);
  const row = page.getByRole("row").filter({ hasText: `@${member}` });
  await expect(row).toContainText("Novice");
  await row.getByRole("link", { name: `@${member}` }).click();
  await expect(page.getByRole("heading", { name: `@${member}` })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pages les plus visitées" })).toBeVisible();

  // XP correction: set the total, then a removal below zero is refused.
  await page.getByLabel("Action").selectOption("set");
  await page.getByLabel("XP", { exact: true }).fill("600");
  await page.getByRole("button", { name: "Modifier l'XP" }).click();
  await expect(page.getByRole("status").filter({ hasText: "total 600 XP" })).toBeVisible();
  await expect(page.getByText("2 · Apprenti")).toBeVisible();
  await page.getByLabel("Action").selectOption("add");
  await page.getByLabel("XP", { exact: true }).fill("-700");
  await page.getByRole("button", { name: "Modifier l'XP" }).click();
  await expect(page.getByRole("status").filter({ hasText: "sous 0" })).toBeVisible();
});
