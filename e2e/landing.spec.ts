import { expect, test } from "@playwright/test";

// Public landing page: structure, honesty of the content and no horizontal scroll.
test.describe("landing page", () => {
  test("has its sections and a single main heading", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    for (const name of [/tes notes/i, /pour tenir le rythme/i, /côté révisions/i, /questions fréquentes/i]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
  });

  test("does not scroll horizontally", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  test("never shows a price, a user count or a testimonial", async ({ page }) => {
    await page.goto("/");
    const text = (await page.locator("body").innerText()).toLowerCase();
    expect(text).not.toMatch(/\d\s?€|€\s?\d|\/\s?mois|\/\s?an\b/);
    expect(text).not.toMatch(/\d+\s*(étudiants|utilisateurs|users)/);
    expect(text).not.toContain("témoignage");
  });

  test("account buttons lead to the login page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Rejoindre la bêta" }).first().click();
    await expect(page).toHaveURL(/\/connexion/);
  });

  test("Explorer la démo leads to the public demo", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Explorer la démo" }).click();
    await expect(page).toHaveURL(/\/demo$/);
  });

  test("has a descriptive title and the hero links to the public calculator", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Revio : calcule ta moyenne et la note à viser");
    await page.getByRole("link", { name: "Calculer ma note à viser, sans compte" }).click();
    await expect(page).toHaveURL(/\/calculateur\/note-a-viser$/);
  });

  test("FAQ answers open with the keyboard", async ({ page }) => {
    await page.goto("/");
    const first = page.locator("details").first();
    await first.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(first).toHaveAttribute("open", "");
  });
});

// The hero (the grade to aim for, no orbiting cards, no demo views), the notes section and the other pillars.
test.describe("landing hero", () => {
  for (const width of [375, 768, 1024, 1440]) {
    test(`does not scroll horizontally at ${width}px, light and dark`, async ({ browser }) => {
      for (const colorScheme of ["light", "dark"] as const) {
        const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme });
        const page = await context.newPage();
        await page.goto("/");
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 600) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 40));
          }
        });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${width}px ${colorScheme}`).toBe(0);
        await context.close();
      }
    });
  }

  test("says first that Revio computes the average and the grade to aim for", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("section", { has: page.getByRole("heading", { level: 1 }) });
    await expect(hero.getByText("Moyenne et notes à viser")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      /Calcule ta moyenne\.\s*Sache quelle note viser\./,
    );
    await expect(hero).toContainText("réussir ton année");
    await expect(hero.getByRole("link", { name: "Rejoindre la bêta" })).toHaveAttribute(
      "href",
      "/connexion?mode=inscription",
    );
    await expect(hero.getByRole("link", { name: "Explorer la démo" })).toHaveAttribute("href", "/demo");
    await expect(page.getByRole("list", { name: "La boucle de Revio" }).getByRole("listitem")).toHaveText([
      // The emoji and the ✦ separators are decorative (aria-hidden) but part of the text content.
      /^\W*Saisis tes notes✦?$/,
      /^\W*Vois ta moyenne✦?$/,
      /^\W*Vise la bonne note✦?$/,
      /^\W*Révise$/,
    ]);
    // The grades come before the other features.
    const ids = await page.locator("main section[id]").evaluateAll((els) => els.map((e) => e.id));
    expect(ids.slice(0, 2)).toEqual(["notes", "piliers"]);
  });

  test("the hero example gives the grade to aim for, or says one grade is not enough", async ({ page }) => {
    await page.goto("/");
    const demo = page.getByRole("article", { name: "Quelle note viser ?" });
    await expect(demo.getByText("Données d'exemple")).toBeVisible();
    await expect(demo).toContainText("convention Revio");
    await expect(demo).toContainText("Moyenne actuelle : 9,42/20");
    const answer = demo.getByRole("status");
    // Retried as a whole: a click made before the page is interactive does nothing.
    await expect(async () => {
      await demo.getByRole("button", { name: "11/20" }).click();
      await expect(answer).toContainText("17,5/20", { timeout: 500 });
    }).toPass();
    await demo.getByRole("button", { name: "10/20" }).click();
    await expect(answer).toContainText("11,5/20");
    await demo.getByRole("button", { name: "12/20" }).click();
    await expect(answer).toContainText("Une seule note ne suffit pas");
    await expect(demo.getByRole("button", { name: "12/20" })).toHaveAttribute("aria-pressed", "true");
  });

  test("has no orbiting cards and no demo view", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("list", { name: "Aperçus de démonstration" })).toHaveCount(0);
    await expect(page.locator(".orbit-card, .orbit-x, .orbit-stage")).toHaveCount(0);
    await expect(page.getByText("Les cartes ci-dessus sont des exemples")).toHaveCount(0);
    // The former deep links of the demo views open nothing any more.
    await page.goto("/#serie");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  // D-106: the page moves a lot, so what loops can be paused (WCAG 2.2.2), and nothing loops with reduced motion.
  test("the looping animations can be paused, and the choice is remembered", async ({ page }) => {
    await page.goto("/");
    const looping = () =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length,
      );
    await expect.poll(looping).toBeGreaterThan(0);
    const pause = page.getByRole("button", { name: "Mettre les animations en pause" });
    await pause.click();
    await expect(page.getByRole("button", { name: "Relancer les animations" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect.poll(looping).toBe(0);
    await page.reload();
    await expect(page.getByRole("button", { name: "Relancer les animations" })).toBeVisible();
    await expect.poll(looping).toBe(0);
    await page.getByRole("button", { name: "Relancer les animations" }).click();
    await expect.poll(looping).toBeGreaterThan(0);
  });

  test("with reduced motion nothing loops anywhere on the page", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length,
    );
    expect(running).toBe(0);
  });

  test("the forest example grows the tree of the chosen length and plants it", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const section = page.locator("#foret");
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByText("Données d'exemple")).toBeVisible();
    await expect(async () => {
      await section.getByRole("button", { name: "Anglais" }).click();
      await expect(section.getByRole("button", { name: "Anglais" })).toHaveAttribute("aria-pressed", "true", {
        timeout: 500,
      });
    }).toPass();
    await section.getByRole("button", { name: "45 min" }).click();
    await expect(section).toContainText("45 min d'Anglais : +45 XP");
    await section.getByRole("button", { name: "Planter cet arbre" }).click();
    const trees = section.getByRole("list", { name: "Arbres plantés" });
    await expect(trees.getByRole("listitem", { name: /^Arbre, Anglais, 45 min$/ })).toHaveCount(1);
    await expect(section.getByRole("status")).toHaveText("Planté en Anglais : arbre, +45 XP.");
    await expect(section).toContainText("1 arbre · 45 XP");
    await section.getByRole("button", { name: "Recommencer" }).click();
    await expect(trees.getByRole("listitem", { name: "Emplacement libre" })).toHaveCount(8);
  });

  test("the other pillars are a grid of four tiles, each with its status, labelled as examples", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.locator("#piliers");
    await section.scrollIntoViewIfNeeded();
    const tiles = section.getByRole("article");
    await expect(tiles).toHaveCount(4);
    for (const name of [
      "Rester motivé · XP",
      "Rester motivé · Série",
      "Réviser avec ses amis",
      "S'organiser",
    ]) {
      await expect(section.getByRole("article", { name })).toBeVisible();
    }
    await expect(section.getByText("En construction", { exact: true })).toHaveCount(3);
    await expect(section.getByText("Bientôt", { exact: true })).toHaveCount(1);
    await expect(section.getByText("Données d'exemple")).toBeVisible();
    const notes = page.locator("#notes");
    await expect(notes.getByRole("article", { name: "Comprendre ses notes" })).toBeVisible();
    await expect(notes).toContainText("convention Revio");
  });

  test("each tile reacts to its own buttons", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" }); // final states at once: no timing in this test
    await page.goto("/");
    const section = page.locator("#piliers");
    await section.scrollIntoViewIfNeeded();

    // Notes: the next grade in Droit moves the overall average (computed by the academic engine).
    const notes = page.getByRole("article", { name: "Comprendre ses notes" });
    await expect(notes).toContainText("13,72 → 14,06");
    await notes.getByRole("button", { name: "Monter la note d'un point" }).click();
    await expect(notes).toContainText("13,72 → 14,17");

    // XP: a 25-minute session gives +25 XP, in lime.
    const xp = section.getByRole("article", { name: "Rester motivé · XP" });
    await xp.getByRole("button", { name: "Terminer une séance de 25 min" }).click();
    await expect(xp.getByText("+25 XP", { exact: true })).toBeVisible();
    await expect(xp).toContainText(/4\s305 XP/);

    // Streak: validating today makes 15 days, once.
    const streak = section.getByRole("article", { name: "Rester motivé · Série" });
    await streak.getByRole("button", { name: /Valider aujourd'hui/ }).click();
    await expect(streak).toContainText("15 jours");
    await expect(streak.getByRole("button", { name: "Aujourd'hui validé" })).toBeDisabled();

    // Friends: one bravo per friend, no counter.
    const friends = section.getByRole("article", { name: "Réviser avec ses amis" });
    await friends.getByRole("button", { name: "Bravo à Léa" }).click();
    await expect(friends.getByRole("button", { name: "Envoyé à Léa" })).toBeDisabled();

    // Organiser: a session is a toggle button.
    const plan = section.getByRole("article", { name: "S'organiser" });
    const wednesday = plan.getByRole("button", { name: /Mer/ });
    await expect(wednesday).toHaveAttribute("aria-pressed", "false");
    await wednesday.click();
    await expect(wednesday).toHaveAttribute("aria-pressed", "true");
    await expect(plan).toContainText("2 séances sur 3 cette semaine");
  });

  test("the grid comes alive once in view: the streak lights up and friends start studying", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.locator("#piliers");
    await section.scrollIntoViewIfNeeded();
    const streak = section.getByRole("article", { name: "Rester motivé · Série" });
    await expect(streak.locator('li[aria-label$=": validé"]')).toHaveCount(6, { timeout: 5000 });
    const friends = section.getByRole("article", { name: "Réviser avec ses amis" });
    await expect(friends.getByText(/^En révision/)).toHaveCount(3, { timeout: 5000 });
  });

  test("with reduced motion the final state is shown at once and nothing loops", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const section = page.locator("#piliers");
    await section.scrollIntoViewIfNeeded();
    const streak = section.getByRole("article", { name: "Rester motivé · Série" });
    await expect(streak.locator('li[aria-label$=": validé"]')).toHaveCount(6, { timeout: 500 });
    await expect(
      section.getByRole("article", { name: "Réviser avec ses amis" }).getByText(/^En révision/),
    ).toHaveCount(3, { timeout: 500 });
    await expect(section.getByRole("article", { name: "Rester motivé · XP" })).toContainText(/4\s280 XP/);
    const looping = await section.evaluate(
      (node) =>
        node
          .getAnimations({ subtree: true })
          .filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length,
    );
    expect(looping).toBe(0);
  });

  test("the session preview ends on +115 XP (65 min + the daily goal)", async ({ page }) => {
    await page.goto("/");
    const preview = page.locator("#apercu");
    await preview.scrollIntoViewIfNeeded();
    await expect(preview.getByLabel("+115")).toBeVisible();
    await expect(preview).toContainText("65 min de révision : +65 XP");
    await expect(preview).toContainText("Objectif du jour atteint : +50 XP");
  });

  test("Rejoindre la bêta and Accès bêta open sign-up, Se connecter opens sign-in", async ({ page }) => {
    await page.goto("/");
    for (const name of ["Rejoindre la bêta", "Se connecter", "Accès bêta"]) {
      const links = page.getByRole("link", { name });
      expect(await links.count(), name).toBeGreaterThan(0);
      for (const href of await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")))) {
        expect(href, name).toBe(name === "Se connecter" ? "/connexion" : "/connexion?mode=inscription");
      }
    }
  });
});

// The sign-in pages wear the app's look (D-106): a coloured example next to the form.
test("the sign-in page shows the coloured example, and a subject tells its grade to aim for", async ({
  page,
}) => {
  await page.goto("/connexion");
  const showcase = page.getByRole("region", { name: /Ta moyenne, ta note à viser/ });
  await expect(showcase.getByText("Données d'exemple")).toBeVisible();
  await expect(showcase).toContainText("convention Revio");
  await expect(async () => {
    await showcase.getByRole("button", { name: "SVT" }).click();
    await expect(showcase).toContainText("14/20", { timeout: 500 });
  }).toPass();
  await expect(showcase.getByRole("button", { name: "SVT" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Mettre les animations en pause" })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
