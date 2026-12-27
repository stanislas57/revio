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
