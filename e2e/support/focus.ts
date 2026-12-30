import { expect, type Locator, type Page } from "@playwright/test";

/**
 * On « Réviser », picks « Chrono libre » (the start screen preselects a planned duration, 45 min). A free session has no
 * planned time, so « Terminer » always credits it (D-66): the tests that only need a finished session use it, because
 * a planned session finished early earns nothing and the clock of the fake server does not move the screen.
 */
export async function chooseFreeTimer(page: Page): Promise<void> {
  await page.getByRole("group", { name: "Combien de temps ?" }).getByText("Libre", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Lancer le chrono libre" })).toBeVisible();
}

/**
 * Taps « Terminer ». A free session under 5 min asks first (no tree, no XP, nothing posted): the tests confirm with
 * « Terminer quand même ». The fake server's clock does not move the screen, so a session advanced to 30 min on the
 * server still looks short here; the server credits it all the same.
 */
export async function finishSession(scope: Page | Locator): Promise<void> {
  await scope.getByRole("button", { name: "Terminer", exact: true }).first().click();
  const anyway = scope.getByRole("button", { name: "Terminer quand même" });
  if (
    await anyway.waitFor({ timeout: 1500 }).then(
      () => true,
      () => false,
    )
  )
    await anyway.click();
}
