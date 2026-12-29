import { expect, type Page } from "@playwright/test";

/**
 * On « Réviser », picks « Chrono libre » (the start screen preselects a planned duration, 45 min). A free session has no
 * planned time, so « Terminer » always credits it (D-66): the tests that only need a finished session use it, because
 * a planned session finished early earns nothing and the clock of the fake server does not move the screen.
 */
export async function chooseFreeTimer(page: Page): Promise<void> {
  await page.getByRole("group", { name: "Combien de temps ?" }).getByText("Libre", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Lancer le chrono libre" })).toBeVisible();
}

/** On « Réviser », opens « Conseils des 3 prochains jours » (closed under the priorities, D-118). */
export async function openThreeDays(page: Page): Promise<void> {
  const details = page.locator("details", { hasText: "Conseils des 3 prochains jours" });
  if (!(await details.evaluate((d) => (d as HTMLDetailsElement).open)))
    await details.getByText("Conseils des 3 prochains jours", { exact: true }).click();
  await expect(page.getByRole("region", { name: "Conseils Revio pour 3 jours" })).toBeVisible();
}
