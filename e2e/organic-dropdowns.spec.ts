import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { addSubject, openSubject } from "./support/notes";
import { chooseFreeTimer } from "./support/focus";

// The organic dropdowns (D-64): « Toutes mes matières (N) » and « Voir toutes les notes (N) » in Notes, and
// « Toutes mes matières (N) » with a search in Focus. Connected scenario: see docs/E2E.md.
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

test.describe("Focus", () => {
  async function fiveSubjects(page: Page, prefix: string) {
    await page.setViewportSize({ width: 390, height: 900 });
    await newAccount(page, prefix);
    for (const name of ["Maths", "Histoire", "Anglais", "Économie", "Physique-Chimie"]) {
      await addSubject(page, name, "2");
    }
    await page.goto("/focus");
  }

  test("three squares and no dropdown for three subjects or fewer", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await newAccount(page, "odf0");
    for (const name of ["Maths", "Histoire", "Anglais"]) await addSubject(page, name, "2");
    await page.goto("/focus");
    await expect(page.getByRole("group", { name: "Matière" }).getByRole("radio")).toHaveCount(4);
    await expect(page.getByRole("button", { name: /Toutes mes matières/ })).toHaveCount(0);
  });

  test("the dropdown lists the other subjects, the chosen one is announced and the session carries it", async ({
    page,
  }) => {
    await fiveSubjects(page, "odf1");
    const group = page.getByRole("group", { name: "Matière" });
    // « Aucune matière » and three subjects as squares.
    await expect(group.locator("div.grid").getByRole("radio")).toHaveCount(4);
    const button = page.getByRole("button", { name: /Toutes mes matières \(5\)/ });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    expect((await button.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    await expect(page.getByLabel("Chercher une matière")).toBeHidden();

    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const list = page.getByRole("list", { name: "Matières" });
    await expect(list.getByRole("listitem")).toHaveCount(2);
    await list.getByRole("radio", { name: /Physique-Chimie/ }).check({ force: true });
    await expect(list.getByRole("radio", { name: /Physique-Chimie/ })).toBeChecked();

    // Closed again, the button says what is chosen.
    await button.click();
    await expect(button).toContainText("Choisie : Physique-Chimie");

    await chooseFreeTimer(page);

    await page.getByRole("button", { name: /^Lancer/ }).click();
    const dialog = page.getByRole("dialog", { name: "Séance en plein écran" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Terminer" }).click();
    await expect(page).toHaveURL(/\/focus\/seance\//);
    await expect(page.getByText("Physique-Chimie", { exact: true })).toBeVisible();
  });

  test("the search ignores case and accents, says kindly when nothing is found, and keeps the choice in sight", async ({
    page,
  }) => {
    await fiveSubjects(page, "odf2");
    await page.getByRole("button", { name: /Toutes mes matières/ }).click();
    const search = page.getByLabel("Chercher une matière");
    // 16 px at least, so a phone does not zoom in.
    expect(await search.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(
      16,
    );

    await search.fill("ECONOMIE");
    const list = page.getByRole("list", { name: "Matières" });
    await expect(list.getByRole("listitem")).toHaveCount(1);
    await expect(list.getByRole("radio", { name: "Économie" })).toBeVisible();
    await search.fill("eco");
    await expect(list.getByRole("radio", { name: "Économie" })).toBeVisible();

    // Choose it, then search for something else: it stays, selected, marked « Ta matière ».
    await list.getByRole("radio", { name: "Économie" }).check({ force: true });
    await search.fill("hist");
    await expect(list.getByRole("radio", { name: /Histoire/ })).toBeVisible();
    const chosen = list.getByRole("radio", { name: /Économie/ });
    await expect(chosen).toBeChecked();
    await expect(list.getByText("Ta matière")).toBeVisible();

    // No result: a kind message (and still the choice).
    await search.fill("zzz");
    await expect(
      page.getByRole("status").filter({ hasText: "Aucune matière ne ressemble à « zzz »" }),
    ).toBeVisible();
    await expect(list.getByRole("radio", { name: /Économie/ })).toBeChecked();

    // Enter in the search field must not start a session.
    await search.press("Enter");
    await expect(page.getByRole("dialog", { name: "Séance en plein écran" })).toHaveCount(0);

    // Empty again: the other subjects are back.
    await search.fill("");
    await expect(list.getByRole("listitem")).toHaveCount(2);
  });

  test("the whole path works with the keyboard", async ({ page }) => {
    await fiveSubjects(page, "odf3");
    const button = page.getByRole("button", { name: /Toutes mes matières/ });
    await button.focus();
    await page.keyboard.press("Space");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Chercher une matière")).toBeFocused();
    await page.keyboard.type("angl");
    // « Anglais » is also one of the squares, which step aside while a search is typed: one radio, not two.
    await expect(page.getByRole("radio", { name: /Anglais/ })).toHaveCount(1);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("radio", { name: /Anglais/ })).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page.getByRole("radio", { name: /Anglais/ })).toBeChecked();
  });

  test("with no subject yet, an encouraging line leads to adding one", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await newAccount(page, "odf4");
    await page.goto("/focus");
    await expect(page.getByText("Pas encore de matière : ajoute-en une")).toBeVisible();
    await expect(page.getByRole("link", { name: "Ajouter une matière" })).toBeVisible();
  });
});
