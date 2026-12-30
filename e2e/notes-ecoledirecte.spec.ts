import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";

// The École Directe link (D-111). No École Directe server is reachable in tests: the answers are read by the unit
// tests and the rules checked by the RLS cases; here, the screens around them. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";
const link = (username: string) =>
  fetch(`${FAKE_URL}/__test/pronote-link`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username, provider: "ecoledirecte" }),
  });

test("École Directe: the form waits for both fields", async ({ page }) => {
  await newAccount(page, "edf");
  await page.goto("/notes");
  await page.getByText("Ajouter des notes", { exact: true }).click();
  await page.getByRole("link", { name: "Connecter École Directe" }).click();
  await expect(page).toHaveURL(/\/notes\/ecoledirecte$/);
  const connect = page.getByRole("region", { name: "Connecter École Directe" });
  const button = connect.getByRole("button", { name: "Connecter École Directe" });
  await expect(button).toBeDisabled();
  await connect.getByLabel("Identifiant École Directe").fill("eleve.test");
  await expect(button).toBeDisabled();
  await expect(connect.getByLabel("Mot de passe")).toHaveAttribute("type", "password");
  await connect.getByLabel("Mot de passe").fill("x");
  await expect(button).toBeEnabled();
});

test("École Directe: a linked account shows its grades next to Pronote, disconnecting erases only its own", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const username = await newAccount(page, "edl");
  expect((await link(username)).ok).toBe(true);

  await page.goto("/notes");
  await page.getByText("Ajouter des notes", { exact: true }).click();
  await expect(page.getByRole("link", { name: "École Directe connecté" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Connecter Pronote" })).toBeVisible();
  await expect(page.getByText("Histoire-géographie").first()).toBeVisible();

  await page.getByRole("link", { name: "École Directe connecté" }).click();
  const card = page.getByRole("region", { name: "École Directe est connecté" });
  await expect(card).toContainText("Lycée de démonstration");
  await expect(card.getByText("Notes synchronisées").locator("..")).toContainText("2");
  // The credentials made by the test server cannot be opened: the background sync recorded why.
  await expect(card.getByRole("alert")).toHaveText(/a expiré\. Déconnecte puis reconnecte ton compte\./);

  // A Pronote link too: erasing École Directe leaves the Pronote grades.
  expect(
    (
      await fetch(`${FAKE_URL}/__test/pronote-link`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username }),
      })
    ).ok,
  ).toBe(true);
  await card.getByRole("button", { name: "Déconnecter" }).click();
  await page.getByRole("button", { name: "Déconnecter et effacer les notes École Directe" }).click();
  await expect(page.getByText("École Directe déconnecté, ses notes sont effacées.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Connecter École Directe" })).toBeVisible();
  await page.goto("/notes/matieres");
  await expect(page.getByText("Histoire-géographie")).toHaveCount(0);
  await expect(page.getByText("Physique-chimie")).toHaveCount(1);
});
