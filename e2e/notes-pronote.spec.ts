import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";

// The Pronote link (D-110). No Pronote server is reachable in tests: the connection itself is checked by the unit
// tests (pure rules) and the RLS cases; here, the screens around it. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

test("Pronote: the three steps, a photo without QR code is refused, nothing is sent", async ({ page }) => {
  await newAccount(page, "prn");
  await page.goto("/notes");
  await page.getByText("Ajouter des notes", { exact: true }).click();
  await page.getByRole("link", { name: "Connecter Pronote" }).click();
  await expect(page).toHaveURL(/\/notes\/pronote$/);
  const connect = page.getByRole("region", { name: "Connecter Pronote" });
  await expect(connect.getByRole("listitem")).toHaveCount(3);
  const button = connect.getByRole("button", { name: "Connecter Pronote" });
  await expect(button).toBeDisabled();

  await connect.getByLabel(/Photographier le QR code/).setInputFiles({
    name: "ecran.png",
    mimeType: "image/png",
    // A plain picture drawn by the browser, with no QR code in it.
    buffer: Buffer.from(
      (
        await page.evaluate(() => {
          const c = document.createElement("canvas");
          c.width = 400;
          c.height = 300;
          const g = c.getContext("2d")!;
          g.fillStyle = "#ede4ff";
          g.fillRect(0, 0, 400, 300);
          g.fillStyle = "#7b2ff7";
          g.fillRect(120, 80, 160, 140);
          return c.toDataURL("image/png");
        })
      ).split(",")[1]!,
      "base64",
    ),
  });
  await expect(page.getByText("Aucun QR code trouvé sur cette photo.", { exact: false })).toBeVisible();
  await connect.getByLabel("Le code à 4 chiffres choisi dans Pronote").pressSequentially("1a2b345");
  await expect(connect.getByLabel("Le code à 4 chiffres choisi dans Pronote")).toHaveValue("1234");
  // Still no QR code read: nothing can be sent.
  await expect(button).toBeDisabled();
});

test("Pronote: a linked account shows its grades, an expired link says so, disconnecting keeps or erases", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const username = await newAccount(page, "prl");
  const res = await fetch(`${FAKE_URL}/__test/pronote-link`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username }),
  });
  expect(res.ok).toBe(true);

  // Mes notes: the synchronised subject is there, and the stale link is read again in the background.
  await page.goto("/notes");
  await page.getByText("Ajouter des notes", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Pronote connecté" })).toBeVisible();
  await expect(page.getByText("Physique-chimie").first()).toBeVisible();

  await page.getByRole("link", { name: "Pronote connecté" }).click();
  const card = page.getByRole("region", { name: "Pronote est connecté" });
  await expect(card).toContainText("Lycée de démonstration");
  await expect(card.getByText("Notes synchronisées").locator("..")).toContainText("2");
  // The token made by the test server cannot be opened: the background sync recorded why.
  await expect(card.getByRole("alert")).toHaveText(/a expiré\. Déconnecte puis reconnecte ton compte\./);
  await card.getByRole("button", { name: "Synchroniser maintenant" }).click();
  await expect(page.getByText(/a expiré/).last()).toBeVisible();

  // Disconnect and keep: the grades stay as ordinary ones.
  await card.getByRole("button", { name: "Déconnecter" }).click();
  await page.getByRole("button", { name: "Déconnecter et garder mes notes" }).click();
  await expect(page.getByText("Pronote déconnecté, tes notes restent.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Connecter Pronote" })).toBeVisible();
  await page.goto("/notes");
  await expect(page.getByText("Physique-chimie").first()).toBeVisible();

  // Linked again, then disconnect and erase: the synchronised subject goes.
  await fetch(`${FAKE_URL}/__test/pronote-link`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username }),
  });
  await page.goto("/notes/pronote");
  await page
    .getByRole("region", { name: "Pronote est connecté" })
    .getByRole("button", { name: "Déconnecter" })
    .click();
  await page.getByRole("button", { name: "Déconnecter et effacer les notes Pronote" }).click();
  await expect(page.getByText("Pronote déconnecté, ses notes sont effacées.")).toBeVisible();
  await page.goto("/notes/matieres");
  // The first Physique-chimie (kept from the first link) stays; the second one, created by the link, is gone.
  await expect(page.getByText("Physique-chimie")).toHaveCount(1);
});
