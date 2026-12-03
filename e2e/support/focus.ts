import { expect, type Page } from "@playwright/test";

/**
 * On « Réviser », picks « Chrono libre » (the start screen preselects a planned duration, 45 min). A free session has no
 * planned time, so « Terminer » always credits it (D-66): the tests that only need a finished session use it, because
 * a planned session finished early earns nothing and the clock of the fake server does not move the screen.
 */
export async function chooseFreeTimer(page: Page): Promise<void> {
  await page.getByText("Autre durée").click();
  await page.getByText("Chrono libre", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Lancer le chrono libre" })).toBeVisible();
}
