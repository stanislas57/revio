import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject } from "./support/notes";

// The category chips are leaves (D-76): two round corners, two sharp ones, a violet-to-blue outline; the chosen one
// fills with the gradient and its text turns white. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("exam kinds and subjects are leaf chips; the chosen one is filled, with white text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "leaf");
  await addSubject(page, "Maths", "4");
  await page.goto("/notes/examens");
  await page.getByRole("button", { name: "Ajouter un examen" }).click();
  const form = page.locator("#exam-form");
  const ds = form.locator(".leaf-chip", { hasText: /^DS$/ });
  const look = () =>
    ds.evaluate((el) => {
      const s = getComputedStyle(el);
      return { radius: s.borderRadius, color: s.color, bg: s.backgroundImage };
    });
  const before = await look();
  expect(before.radius).toBe("18px 4px");
  expect(before.bg).toContain("linear-gradient");
  expect(before.color).not.toBe("rgb(255, 255, 255)");
  await ds.click();
  // A tap moves on to the next question (D-81): back to the first one, DS is the filled leaf.
  await form.getByRole("button", { name: "Quel examen ? DS. Modifier" }).click();
  await expect.poll(async () => (await look()).color).toBe("rgb(255, 255, 255)");
  // The subject kind tag in « Matières et notes » is a small leaf too.
  await page.goto("/notes/matieres");
  await expect(page.locator(".leaf-chip-tag")).toHaveCount(0); // no kind given: no tag
});
