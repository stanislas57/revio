import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject } from "./support/notes";

// The agenda on a phone: the order of the controls above the calendar, and the title of a revision card.
// Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("phone: the Jour / Semaine / Mois choice, then « Planifier une révision » and « Aujourd'hui », nothing overflows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await newAccount(page, "agm");
  for (const vue of ["semaine", "jour", "mois"]) {
    await page.goto(`/agenda?vue=${vue}`);
    const choice = page.getByRole("group", { name: "Affichage" });
    const plan = page.getByRole("link", { name: /Planifier une révision/ }).first();
    const today = page.getByRole("link", { name: "Aujourd'hui", exact: true });
    const [c, p, t] = await Promise.all([choice.boundingBox(), plan.boundingBox(), today.boundingBox()]);
    // The choice is above; then the two buttons side by side, « Planifier » first.
    expect(p!.y).toBeGreaterThan(c!.y + c!.height - 1);
    expect(Math.abs(p!.y - t!.y)).toBeLessThan(6);
    expect(p!.x).toBeLessThan(t!.x);
    // Everything inside the screen.
    for (const box of [c!, p!, t!]) expect(box.x + box.width).toBeLessThanOrEqual(375);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
  }
});

test("a revision card writes the subject, not « Révision Maths »; the stored title is unchanged", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "agt");
  await addSubject(page, "Maths", "4");
  await page.goto("/notes/temps");
  await page.getByRole("button", { name: "Placer dans mon emploi du temps" }).click();
  await page.getByRole("link", { name: "Voir ma semaine" }).click();

  // Week: « Maths » on a card labelled « Révision » for screen readers; no card is written « Révision Maths ».
  await expect(page.getByRole("link", { name: /Maths.*Révision/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Révision Maths/ })).toHaveCount(0);

  // Day: the card writes « Maths », and the real title is still the one of the buttons.
  await page
    .getByRole("link", { name: /Maths.*Révision/ })
    .first()
    .click();
  await expect(page).toHaveURL(/vue=jour/);
  await expect(page.getByRole("button", { name: "Modifier Révision Maths" }).first()).toBeVisible();
  await expect(page.getByText("Révision Maths", { exact: true })).toHaveCount(0);
});
