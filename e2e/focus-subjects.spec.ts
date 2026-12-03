import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject } from "./support/notes";
import { chooseFreeTimer } from "./support/focus";

// « Réviser »: the subject of a session is chosen among small squares. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("the subjects are small squares: none by default, one chosen, the session carries it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await newAccount(page, "fsq");
  await addSubject(page, "Maths", "4");
  await addSubject(page, "Sciences de la vie et de la Terre", "2");
  await page.goto("/focus");

  const group = page.getByRole("group", { name: "Matière" });
  const radios = group.getByRole("radio");
  await expect(radios).toHaveCount(3); // no subject, and the two subjects
  await expect(group.getByRole("radio", { name: "Aucune matière" })).toBeChecked();

  // Every square is small (80 px) so that all of them are seen at once, and nothing overflows on a phone.
  for (const box of await group
    .locator("label")
    .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))) {
    expect(Math.round(box)).toBe(80);
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);

  // One subject at a time, chosen as before (the form still sends `subjectId`).
  await group.getByRole("radio", { name: /^Maths/ }).check({ force: true });
  await expect(group.getByRole("radio", { name: "Aucune matière" })).not.toBeChecked();
  await chooseFreeTimer(page);
  await page.getByRole("button", { name: /^Lancer/ }).click();
  // The session opens full screen; ending it shows the summary, which names the subject that was chosen.
  const dialog = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Terminer" }).click();
  await expect(page).toHaveURL(/\/focus\/seance\//);
  await expect(page.getByText("Maths", { exact: true })).toBeVisible();
});
