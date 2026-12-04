import { expect, test } from "@playwright/test";

// The proposals page (public, not linked): three gradients for the home squares and three organic chips, to choose from.
test("the proposals page shows the three gradients and the three chips, every chip can be picked", async ({
  page,
}) => {
  await page.goto("/design-system/propositions");
  await expect(page.getByRole("heading", { level: 1, name: "Propositions" })).toBeVisible();
  for (const v of ["A", "B", "C"]) {
    await expect(page.getByRole("list", { name: `Carrés, variante ${v}` }).getByRole("listitem")).toHaveCount(
      5,
    );
  }
  for (const v of ["1", "2", "3"]) {
    const group = page.getByRole("group", { name: `Pastilles, variante ${v}` });
    await group.getByRole("button", { name: "Option" }).click();
    await expect(group.getByRole("button", { name: "Option" })).toHaveAttribute("aria-pressed", "true");
    await expect(group.getByRole("button", { name: "Spécialité" })).toHaveAttribute("aria-pressed", "false");
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});
