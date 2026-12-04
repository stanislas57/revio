import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject } from "./support/notes";

// The elements of the design that have no backend yet: shown « Bientôt » or as samples, every control off; and the two that
// are real (the back arrow, « Réviser N min ce soir »). Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("notes: the unbuilt elements are marked and off, « Réviser N min ce soir » opens Focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "soon2");
  await addSubject(page, "Maths", "4");

  await page.goto("/notes");
  const period = page.getByRole("group", { name: "Période (bientôt)" });
  await expect(period.getByRole("button", { name: "Trimestre 1" })).toBeDisabled();
  const revise = page.getByRole("link", { name: /^Réviser \d+ min ce soir$/ });
  await expect(revise).toHaveAttribute("href", "/focus");
  await revise.click();
  await expect(page).toHaveURL(/\/focus/);

  await page.goto("/notes/importer");
  await expect(page.getByRole("button", { name: "Envoyer depuis mon téléphone (bientôt)" })).toBeDisabled();

  await page.goto("/notes/scenarios");
  await expect(page.getByRole("region", { name: /Trois rythmes de révision \(exemple/ })).toContainText(
    "Données d'exemple",
  );
  await expect(page.getByRole("button", { name: "Appliquer le scénario réaliste (bientôt)" })).toBeDisabled();
});
