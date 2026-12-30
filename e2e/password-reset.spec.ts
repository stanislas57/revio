import { expect, test, type Page } from "@playwright/test";

// Forgotten password, end to end against the local fake Supabase (it sends no e-mail: the test reads the link).
// Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";
const OLD = "Test-Orbite-2026!";
const NEW = "Nouvelle-Comete-47?";

async function recoveryLink(email: string): Promise<string | null> {
  const res = await fetch(`${FAKE_URL}/__test/recovery-link`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return ((await res.json()) as { link: string | null }).link;
}

async function askForLink(page: Page, email: string) {
  await page.goto("/connexion");
  await page.getByRole("link", { name: "Mot de passe oublié ?" }).click();
  await expect(page).toHaveURL(/\/mot-de-passe-oublie$/);
  await expect(page.getByRole("button", { name: "Recevoir le lien" })).toBeVisible();
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Recevoir le lien" }).click();
  await expect(page.getByRole("status")).toContainText("Si un compte existe");
}

test("a forgotten password is replaced through the e-mailed link", async ({ page, browser }) => {
  const email = `reset-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
  await page.goto("/connexion");
  await page.getByRole("button", { name: /Inscris-toi/ }).click();
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(OLD);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByRole("heading", { name: "Choisis ton pseudo" })).toBeVisible();
  await page.context().clearCookies();

  // Without a reset link, the screen is not offered.
  await page.goto("/nouveau-mot-de-passe");
  await expect(page).toHaveURL(/\/connexion/);

  await askForLink(page, email);
  // A second click must not break the first link.
  await page.getByRole("button", { name: "Recevoir le lien" }).click();
  await expect(page.getByRole("button", { name: "Recevoir le lien" })).toBeEnabled();
  const link = await recoveryLink(email);
  expect(link).toContain("/auth/recuperation?code=");

  // Opened in another browser: refused (PKCE), and the code stays usable in the right one.
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.goto(link!);
  await expect(otherPage).toHaveURL(/\/mot-de-passe-oublie\?erreur=lien/);
  await other.close();

  await page.goto(link!);
  await expect(page).toHaveURL(/\/nouveau-mot-de-passe$/);
  const save = page.getByRole("button", { name: "Enregistrer le mot de passe" });
  await page.getByLabel("Nouveau mot de passe").fill(OLD);
  await page.getByLabel("Confirme-le").fill(OLD);
  await save.click();
  await expect(page.getByText(/différent de l'ancien/)).toBeVisible();

  await page.getByLabel("Nouveau mot de passe").fill(NEW);
  await page.getByLabel("Confirme-le").fill(NEW);
  await save.click();
  await expect(page.getByText("Mot de passe modifié.")).toBeVisible();

  // The old password no longer works, the new one does.
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(OLD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText(/E-mail ou mot de passe incorrect/)).toBeVisible();
  await page.getByLabel("Mot de passe").fill(NEW);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/accueil/);

  // Signed in the normal way: still no password change without a new link.
  await page.goto("/nouveau-mot-de-passe");
  await expect(page).toHaveURL(/\/mot-de-passe-oublie$/);
});

test("an unknown address gets the same answer, and a bad link is explained", async ({ page }) => {
  const email = `nobody-${Date.now()}@example.test`;
  await askForLink(page, email);
  expect(await recoveryLink(email)).toBeNull();

  await page.goto("/auth/recuperation?code=invalid");
  await expect(page.getByText(/Lien de réinitialisation invalide/)).toBeVisible();
});
