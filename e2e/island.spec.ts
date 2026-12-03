import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";

// « Mon île » on the profile and its progression on the island page (D-65). Connected scenario: docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";

async function earn95(page: Page, username: string) {
  await page.goto("/focus");
  await page.getByRole("button", { name: /^Lancer/ }).click();
  await expect(page.getByRole("dialog", { name: "Séance en plein écran" })).toBeVisible();
  const res = await fetch(`${FAKE_URL}/__test/advance-clock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ minutes: 45, username }),
  });
  expect(res.ok).toBe(true);
  await page.reload();
  await page
    .getByRole("dialog", { name: "Séance en plein écran" })
    .getByRole("button", { name: "Terminer" })
    .click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
}

test("the profile has an « Mon île » section with the progression, kind when nothing is built yet", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await newAccount(page, "isl0");
  await page.goto("/profil");
  const island = page.getByRole("region", { name: "Mon île" });
  await expect(island).toBeVisible();
  await expect(island.getByText("0 bâtiment sur 4")).toBeVisible();
  await expect(island.getByText("Prochain : Cabane. Il te manque 90 XP.")).toBeVisible();
  await expect(island.getByRole("progressbar", { name: "Progression de ton île" })).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
  await expect(island.getByRole("img", { name: /terrain vide/ })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);

  // The whole card leads to the island page.
  await page.getByRole("link", { name: "Voir mon île" }).click();
  await expect(page).toHaveURL(/\/profil\/village$/);
});

test("build, and the profile and the island page both show the progression and the next step", async ({
  page,
}) => {
  const me = await newAccount(page, "isl1");
  await earn95(page, me);

  await page.goto("/profil");
  await expect(
    page.getByRole("region", { name: "Mon île" }).getByText("Tu peux construire : Cabane (90 XP)."),
  ).toBeVisible();

  await page.goto("/profil/village");
  await page.getByRole("button", { name: /Construire : Cabane/ }).click();
  await expect(page.getByRole("status")).toContainText("Bravo");

  const progress = page.getByRole("region", { name: "Ma progression" });
  await expect(progress.getByText("1 bâtiment sur 4")).toBeVisible();
  await expect(progress.getByText("25 %")).toBeVisible();
  await expect(progress.getByText("Prochain : Atelier. Il te manque 145 XP.")).toBeVisible();
  await expect(progress.getByRole("link", { name: "Lance une séance pour gagner de l'XP" })).toBeVisible();

  await page.goto("/profil");
  const island = page.getByRole("region", { name: "Mon île" });
  await expect(island.getByText("1 bâtiment sur 4")).toBeVisible();
  await expect(island.getByText("5 XP à dépenser.")).toBeVisible();
  await expect(island.getByRole("img", { name: /Ton village : Cabane/ })).toBeVisible();
});
