import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, pickExamChoice } from "./support/notes";

// The category chips are leaves (D-76): two round corners, two sharp ones, a violet-to-blue outline; the chosen one
// fills with the gradient and its text turns white. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("the ready-made exam days are leaf chips; the chosen one is filled, with white text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newAccount(page, "leaf");
  await addSubject(page, "Maths", "4");
  await page.goto("/notes/examens");
  await page.getByRole("button", { name: "Ajouter un examen" }).click();
  const form = page.locator("#exam-form");
  // The kind and the subject are dropdowns now (D-94); the ready-made days stay leaf chips.
  await pickExamChoice(form, "Type d'examen", "DS");
  await pickExamChoice(form, "Matière de l'examen", "Maths");
  const ds = form.locator(".leaf-chip", { hasText: /^Demain$/ });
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
  // A tap moves on to the next question (D-81): back one step, « Demain » is the filled leaf.
  await form.getByRole("button", { name: "Retour" }).click();
  await expect.poll(async () => (await look()).color).toBe("rgb(255, 255, 255)");
  // The subject kind tag in « Matières et notes » is a small leaf too.
  await page.goto("/notes/matieres");
  await expect(page.locator(".leaf-chip-tag")).toHaveCount(0); // no kind given: no tag
});
