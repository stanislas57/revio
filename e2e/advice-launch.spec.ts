import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { openThreeDays } from "./support/focus";
import { addSubject } from "./support/notes";

// « Lancer » on today's advice starts the suggested session at once, on that subject (D-100). Connected scenario.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("today's « Lancer » starts a session of the suggested length right away", async ({ page }) => {
  await newAccount(page, "advl");
  await addSubject(page, "Maths", "2");
  await page.goto("/focus");
  await openThreeDays(page);
  const advice = page.getByRole("region", { name: "Conseils Revio pour 3 jours" });
  const launch = advice.getByRole("button", { name: /^Maths : lancer \d+ min$/ });
  await expect(launch).toHaveCount(1);
  const minutes = Number((await launch.getAttribute("aria-label"))?.match(/\d+/)?.[0]);
  expect(minutes).toBeGreaterThan(0);
  await launch.click();

  // No stop on the start form: the running session opens, counting down from the suggested length.
  const full = page.getByRole("dialog", { name: "Séance en plein écran" });
  await expect(full).toBeVisible();
  await expect(full).toContainText(new RegExp(`\\b${minutes - 1}:[0-5]\\d`));
  await expect(page.getByRole("button", { name: /^Maths : lancer \d+ min$/ })).toHaveCount(0);
});
