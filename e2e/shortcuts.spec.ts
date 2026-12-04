import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject } from "./support/notes";

// Two shortcuts of the design: the back arrow of the agenda and « Réviser N min ce soir ». Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("agenda: the back arrow leads back to the week", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "soon");
  for (const view of ["jour", "mois"]) {
    await page.goto(`/agenda?vue=${view}`);
    await page.getByRole("link", { name: "Retour à la semaine" }).click();
    await expect(page).toHaveURL(/vue=semaine/);
  }
});

test("notes: « Réviser N min ce soir » opens Focus", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "soon2");
  await addSubject(page, "Maths", "4");
  await page.goto("/notes");
  const revise = page.getByRole("link", { name: /^Réviser \d+ min ce soir$/ });
  await expect(revise).toHaveAttribute("href", "/focus");
  await revise.click();
  await expect(page).toHaveURL(/\/focus/);
});
