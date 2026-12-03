import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";

// The organic dropdowns (D-64): « Toutes mes matières (N) » and « Voir toutes les notes (N) » in Notes. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

async function addGrade(page: Page, subject: string, value: string) {
  const card = await openSubject(page, subject);
  await card.getByRole("button", { name: "Ajouter une note" }).click();
  await card.getByLabel("Note", { exact: true }).fill(value);
  await card.getByRole("button", { name: "Ajouter la note" }).click();
  await expect(card.getByText(`${value}/20`).first()).toBeVisible();
}

test.describe("Notes", () => {
  test("three subjects or fewer, three grades or fewer: no dropdown, and a kind message for a subject with no grade", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await newAccount(page, "odn0");
    await addSubject(page, "Maths", "4");
    await addSubject(page, "Histoire", "2");
    await addGrade(page, "Maths", "12");
    await addGrade(page, "Maths", "14");
    await addGrade(page, "Maths", "16");

    await page.goto("/notes/matieres");
    await expect(page.getByRole("button", { name: /Toutes mes matières/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Voir toutes les notes/ })).toHaveCount(0);
    const maths = page.getByRole("list", { name: "Mes matières" }).getByRole("listitem").first();
    await expect(maths).toContainText("12");
    await expect(maths).toContainText("16");
    // A subject with no grade invites to add the first one.
    await expect(page.getByText("Pas encore de note : ajoute la première !")).toBeVisible();
  });

  test("four subjects: three shown, the others behind « Toutes mes matières (4) », which opens, closes and works with the keyboard", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await newAccount(page, "odn1");
    for (const name of ["Maths", "Histoire", "Anglais", "Philo"]) await addSubject(page, name, "2");

    await page.goto("/notes/matieres");
    const shown = page.getByRole("list", { name: "Mes matières" }).getByRole("listitem");
    await expect(shown).toHaveCount(3);

    const button = page.getByRole("button", { name: "Toutes mes matières (4)" });
    const panelId = await button.getAttribute("aria-controls");
    expect(panelId).toBeTruthy();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    expect((await button.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    const others = page.getByRole("list", { name: "Les autres matières" });
    // Closed: nothing inside can be seen or reached.
    await expect(others).toBeHidden();

    // Opens with the keyboard (Enter), the other subject is there with the same card.
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(`#${panelId}`)).toBeVisible();
    await expect(others.getByRole("listitem")).toHaveCount(1);
    await expect(others.getByRole("link", { name: /^(Maths|Histoire|Anglais|Philo)/ })).toBeVisible();

    // Closes with Space.
    await page.keyboard.press("Space");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(others).toBeHidden();

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
  });

  test("a subject with more than three grades shows its last three and « Voir toutes les notes (N) » lists them all", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await newAccount(page, "odn2");
    await addSubject(page, "Maths", "4");
    for (const v of ["8", "10", "12", "14", "16"]) await addGrade(page, "Maths", v);

    await page.goto("/notes/matieres");
    const card = page.getByRole("list", { name: "Mes matières" }).getByRole("listitem").first();
    const more = card.getByRole("button", { name: "Voir toutes les notes (5)" });
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await expect(card.getByRole("group", { name: /Voir toutes les notes/ })).toBeHidden();
    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    const all = card.getByRole("group", { name: /Voir toutes les notes/ }).getByRole("listitem");
    await expect(all).toHaveCount(5);
    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "false");
  });

  test("the animation is cut with « Réduire les animations »", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await newAccount(page, "odn3");
    for (const name of ["Maths", "Histoire", "Anglais", "Philo"]) await addSubject(page, name, "2");
    await page.goto("/notes/matieres");
    await page.evaluate(() => document.documentElement.setAttribute("data-motion", "reduce"));
    const panel = page
      .getByRole("button", { name: "Toutes mes matières (4)" })
      .locator("xpath=following-sibling::*[1]");
    // With the setting, there is no transition at all.
    expect(await panel.evaluate((el) => getComputedStyle(el).transitionProperty)).toBe("none");
    // The system preference removes the transition altogether.
    await page.evaluate(() => document.documentElement.removeAttribute("data-motion"));
    expect(await panel.evaluate((el) => getComputedStyle(el).transitionProperty)).not.toBe("none");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await panel.evaluate((el) => getComputedStyle(el).transitionProperty)).toBe("none");
  });

  test("on a computer, the same dropdown sits under the big cards", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await newAccount(page, "odn4");
    for (const name of ["Maths", "Histoire", "Anglais", "Philo", "SVT"]) await addSubject(page, name, "2");
    await page.goto("/notes");
    await expect(page.getByRole("list", { name: "Mes matières" }).getByRole("listitem")).toHaveCount(3);
    await page.getByRole("button", { name: "Toutes mes matières (5)" }).click();
    await expect(page.getByRole("list", { name: "Les autres matières" }).getByRole("listitem")).toHaveCount(
      2,
    );
  });
});
