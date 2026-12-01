import { expect, test } from "@playwright/test";
import { parisDatePlus } from "./support/dates";
import { newAccount } from "./support/new-account";

// « Valider mes cours » (D-61). Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("a past revision is validated by hand, stays so, and can be un-validated", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "chk");
  const yesterday = parisDatePlus(-1);

  // A revision of yesterday, added with the detailed form.
  await page.goto(`/agenda?vue=jour&date=${yesterday}`);
  await page.getByText("Saisie détaillée").click();
  await page.getByRole("button", { name: "Ajouter à l'agenda", exact: true }).click();

  const validate = page.getByRole("button", { name: "Valider : Révision" });
  await expect(validate).toHaveAttribute("aria-pressed", "false");
  await validate.click();
  const done = page.getByRole("button", { name: "Validé : Révision" });
  await expect(done).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(done).toHaveAttribute("aria-pressed", "true");

  await done.click();
  await expect(validate).toHaveAttribute("aria-pressed", "false");

  // A revision of tomorrow has nothing to validate; the link of the week leads to today.
  await page.goto("/agenda?vue=semaine");
  await page.getByRole("link", { name: "Valider mes cours" }).click();
  await expect(page).toHaveURL(new RegExp(`vue=jour&date=${parisDatePlus(0)}`));
  await page.goto(`/agenda?vue=jour&date=${parisDatePlus(1)}`);
  await page.getByText("Saisie détaillée").click();
  await page.getByRole("button", { name: "Ajouter à l'agenda", exact: true }).click();
  await expect(page.getByRole("button", { name: "Modifier Révision" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Valider : / })).toHaveCount(0);
});
