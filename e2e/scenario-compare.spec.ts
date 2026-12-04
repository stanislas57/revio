import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";

// « Comparer deux scénarios » (D-81): A and B side by side, the gap, then subject by subject.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("a saved scenario is compared with today, then with another one", async ({ page }) => {
  await newAccount(page, "cmp");
  await addSubject(page, "Maths", "1");
  const card = await openSubject(page, "Maths");
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill("10");
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText("10/20")).toBeVisible();

  await page.goto("/notes/simulateur");
  const compare = page.getByRole("region", { name: "Comparer deux scénarios" });
  await expect(compare).toContainText("Enregistre un scénario");

  // Two scenarios from the simulator: 16 then 12 in Maths.
  const sim = page.getByRole("region", { name: "Simulateur" });
  for (const note of ["16", "12"]) {
    await page.getByLabel(/^Ta note au prochain contrôle/).fill(note);
    await sim.getByRole("button", { name: "Enregistrer comme scénario" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: `Maths : ${note}/20` })).toBeVisible();
  }
  await page.reload();

  // A = today (10,0), B = the first saved scenario.
  const a = compare.locator('[data-side="a"]');
  const b = compare.locator('[data-side="b"]');
  await expect(a).toContainText("10,0");
  await compare.getByLabel("Scénario B").selectOption({ label: "Maths : 16/20" });
  await expect(b).toContainText("13,0");
  await expect(b).toContainText("le meilleur des deux");
  await expect(compare).toContainText("Maths : 16/20 : +3,0 pt de moyenne générale");
  const table = compare.getByRole("table", { name: "Matière par matière" });
  await expect(table.getByRole("row", { name: /Maths/ })).toContainText("B +3,0");

  // Two scenarios against each other: 12 → 11,0 against 16 → 13,0.
  await compare.getByLabel("Scénario A").selectOption({ label: "Maths : 12/20" });
  await expect(a).toContainText("11,0");
  await expect(compare).toContainText("+2,0 pt");
});
