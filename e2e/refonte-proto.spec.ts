import { expect, test } from "@playwright/test";

// The redesign prototype (public, not linked): three variants; the deletions are simulated in the page.
test("the redesign prototype shows each variant, with deletions that can be undone", async ({ page }) => {
  for (const v of ["A", "B", "C"]) {
    await page.goto(`/design-system/refonte?v=${v}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Revio, en plus clair et plus vivant" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: new RegExp(`^${v} ·`) })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
  }

  await page.goto("/design-system/refonte?v=A");
  const grade = page.getByRole("button", { name: "Supprimer 12,5/20 (Contrôle 2) en Mathématiques" });
  await grade.click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("Cette note de Mathématiques, et elle seule.");
  await dialog.getByRole("button", { name: "Supprimer la note" }).click();
  await expect(grade).toHaveCount(0);
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(grade).toBeVisible();

  await page.getByRole("button", { name: "Supprimer mon relevé" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Les 4 notes importées");
  await page.getByRole("button", { name: "Garder" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Supprimer la matière" }).first().click();
  await expect(page.getByRole("alertdialog")).toContainText("Ses 4 notes");
  await page.getByRole("button", { name: "Supprimer la matière et ses notes" }).click();
  await expect(page.getByRole("button", { name: /Mathématiques/, expanded: true })).toHaveCount(0);
});

test("the prototype launches a revision session that plants a tree in the forest", async ({ page }) => {
  await page.goto("/design-system/refonte?v=B");
  const revise = page.getByRole("region", { name: "Réviser", exact: true });
  await revise.getByRole("button", { name: "25 min", exact: true }).click();
  await revise.getByRole("button", { name: "Lancer 25 min" }).click();
  for (let i = 0; i < 5; i += 1) await revise.getByRole("button", { name: "+5 min (aperçu)" }).click();
  await expect(revise).toContainText("Un arbuste rejoint ta forêt");
  await expect(page.getByRole("list", { name: "13 arbres" })).toBeVisible();

  await revise.getByRole("button", { name: "Encore une séance" }).click();
  await revise.getByRole("button", { name: "Lancer 25 min" }).click();
  await revise.getByRole("button", { name: "Arrêter" }).click();
  await expect(revise).toContainText("Ta forêt, elle, est intacte");
  await expect(page.getByRole("list", { name: "13 arbres" })).toBeVisible();
});

test("variant B opens as a phone app with its four tabs", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/design-system/refonte/telephone/app?ecran=notes");
  await expect(page.getByRole("heading", { level: 1, name: "Mes notes" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await nav.getByRole("button", { name: "Forêt" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ma forêt" })).toBeVisible();
  await page.getByRole("button", { name: "Planter un nouvel arbre" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Réviser" })).toBeVisible();
  await page.getByRole("button", { name: "Lancer 25 min" }).click();
  await expect(nav).toHaveCount(0);
  await page.goto("/design-system/refonte/telephone");
  await expect(page.getByRole("heading", { level: 1, name: "Revio sur téléphone" })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});
