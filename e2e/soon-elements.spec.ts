import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject } from "./support/notes";

// The elements of the design that have no backend yet: shown « Bientôt » or as samples, every control off; and the back
// arrow, which is real. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("notes: the unbuilt elements are marked and off", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await newAccount(page, "soon2");
  await addSubject(page, "Maths", "4");

  // The period switch and « Envoyer depuis mon téléphone » are gone (D-74).
  await page.goto("/notes");
  await expect(page.getByRole("group", { name: "Période (bientôt)" })).toHaveCount(0);
  await page.goto("/notes/importer");
  await expect(page.getByRole("button", { name: /Envoyer depuis mon téléphone/ })).toHaveCount(0);

  await page.goto("/notes/scenarios");
  await expect(page.getByRole("region", { name: /Trois rythmes de révision \(exemple/ })).toContainText(
    "Données d'exemple",
  );
  await expect(page.getByRole("button", { name: "Appliquer le scénario réaliste (bientôt)" })).toBeDisabled();
});
