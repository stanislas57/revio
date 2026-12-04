import { expect, test } from "@playwright/test";
import { parisDatePlus } from "./support/dates";
import { newAccount } from "./support/new-account";
import { addSubject } from "./support/notes";

// Connected scenario (fake Supabase server): `npm run test:e2e:connected`.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

test("home: the landing's title, then organic cards that lead to their pages", async ({ page }) => {
  const username = await newAccount(page, "home");
  await page.goto("/accueil");
  // ONE thing to do (D-63): a new account has no subject, so the action is to add one.
  const action = page.getByRole("region", { name: "Ajoute ta première matière" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ajoute ta première matière");
  await expect(action.getByText("Ta prochaine action")).toBeVisible();
  await expect(action.getByRole("link", { name: "Ajouter ma matière" })).toHaveAttribute(
    "href",
    "/notes/importer#ajouter-matiere",
  );
  await expect(page.getByText(`Accueil · Salut, ${username} !`)).toBeVisible();

  // The cards of the dashboard, each one link (one tab stop) to its page.
  for (const [name, url] of [
    ["Voir tous les niveaux", /\/profil#niveaux$/],
    ["Voir ma série", /\/profil$/],
    ["Voir mes statistiques", /\/profil\/statistiques$/],
    ["Voir mes amis", /\/social$/],
  ] as const) {
    await page.goto("/accueil");
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(url);
  }

  await page.goto("/accueil");
  // The strip repeats its tiles to loop: the real one is the first.
  await expect(page.getByText("Niveau 1 · Novice").first()).toBeVisible();
  await expect(page.getByText("Lance ta première séance Focus.").first()).toBeVisible();
  await expect(page.getByText("Ajoute ton premier ami.").first()).toBeVisible();
  // No subject yet: the Revio advice asks for one first.
  const advice = page.getByRole("region", { name: "Conseils Revio pour 3 jours" });
  await expect(advice).toContainText("Ajoute tes matières et ton objectif");
  await expect(advice.getByRole("link", { name: "Ajouter une matière" })).toHaveAttribute(
    "href",
    "/notes/ajouter",
  );
});

test("home: the Revio advice for three days, with « Lancer » for today (D-84)", async ({ page }) => {
  await newAccount(page, "homeadvice");
  await addSubject(page, "Chimie", "2");

  await page.goto("/accueil");
  const advice = page.getByRole("region", { name: "Conseils Revio pour 3 jours" });
  await expect(advice).toContainText("Des suggestions Revio");
  await expect(advice).toContainText("pas une méthode officielle");
  const days = advice.getByRole("list", { name: "Les trois prochains jours" }).locator(":scope > li");
  await expect(days).toHaveCount(3);
  await expect(days.nth(0)).toContainText("Aujourd'hui");
  await expect(days.nth(1)).toContainText("Demain");
  await expect(days.nth(2)).toContainText("Après-demain");
  await expect(days.nth(0)).toHaveAttribute("data-advice-day", parisDatePlus(0));

  // Without a grade, a first round of the subject, the whole daily goal (30 min by default).
  await expect(days.nth(0)).toContainText("Chimie");
  await expect(days.nth(0)).toContainText("30 min");
  await expect(days.nth(0)).toContainText("Premier tour");
  // Only today can be started; it opens Réviser with the subject chosen.
  await expect(advice.getByRole("link", { name: /^Lancer/ })).toHaveCount(1);
  await advice.getByRole("link", { name: "Lancer 30 min : Chimie" }).click();
  await expect(page).toHaveURL(/\/focus\?matiere=[0-9a-f-]+#nouvelle-seance$/);
  await expect(page.getByRole("region", { name: "Conseils Revio pour 3 jours" })).toBeVisible();
});

test.describe("home: the squares slide slowly by themselves and can be taken by hand (D-56)", () => {
  const strip = (page: import("@playwright/test").Page) => page.getByTestId("auto-strip");
  const left = (page: import("@playwright/test").Page) => strip(page).evaluate((el) => el.scrollLeft);
  /** The width of one set of tiles: the position always stays in [one set, two sets). */
  const setWidth = (page: import("@playwright/test").Page) =>
    strip(page).evaluate((el) => (el.querySelector("ul") as HTMLElement).offsetWidth);

  test("the squares read as one violet-to-blue band: violet first, blue last, white text (D-75)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await newAccount(page, "band");
    await page.goto("/accueil");
    const bg = (name: string) =>
      page.getByRole("link", { name, exact: true }).evaluate((a) => {
        // The link is laid over the square: the painted block is its previous sibling.
        const el = a.previousElementSibling as HTMLElement;
        return [getComputedStyle(el).backgroundImage, getComputedStyle(el).color];
      });
    const [levelBg, levelText] = await bg("Voir tous les niveaux");
    const [friendsBg] = await bg("Voir mes amis");
    expect(levelBg).toContain("rgb(123, 47, 247)"); // #7B2FF7 starts the band
    expect(friendsBg).toContain("rgb(37, 99, 235)"); // #2563EB ends it
    expect(levelText).toBe("rgb(255, 255, 255)");
  });

  test("four small squares, real links, and they slide by themselves for good (no pause button)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await newAccount(page, "strip");
    await page.goto("/accueil");
    const region = page.getByRole("region", { name: "Tes chiffres : niveau, série, séances et amis" });
    await expect(region).toBeVisible();
    // The real tiles are four links (the look-alikes are hidden from assistive technology and out of the tab order).
    for (const name of ["Voir tous les niveaux", "Voir ma série", "Voir mes statistiques", "Voir mes amis"]) {
      await expect(page.getByRole("link", { name, exact: true })).toHaveCount(1);
    }
    expect(await strip(page).locator("[data-copy=true] a[tabindex='-1']").count()).toBeGreaterThanOrEqual(8);
    // The tiles are small squares.
    const box = (await page.getByRole("link", { name: "Voir ma série", exact: true }).boundingBox())!;
    expect(Math.abs(box.width - box.height)).toBeLessThan(2);
    expect(box.width).toBeLessThan(190);

    // It slides by itself, smoothly (about 44 px a second), and stays in the second set when it loops.
    await page.mouse.move(0, 0);
    const a = await left(page);
    await page.waitForTimeout(2500);
    const b = await left(page);
    expect(b).toBeGreaterThan(a);
    expect(b - a).toBeLessThan(220);
    const w = await setWidth(page);
    expect(b).toBeGreaterThanOrEqual(w - 1);
    expect(b).toBeLessThan(2 * w + 1);

    // No pause button: it never stops by itself (it keeps going even with a finger or a pointer resting nearby).
    await expect(page.getByRole("button", { name: /pause|défilement/i })).toHaveCount(0);
    const c = await left(page);
    await page.waitForTimeout(1500);
    expect(await left(page)).not.toBe(c);
  });

  test("the mouse takes hold of the strip: drag, flick, keep sliding after the let-go, and take over the drift again", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await newAccount(page, "strip2");
    await page.goto("/accueil");
    // The bottom bar floats over the end of the screen (D-73): the strip is brought to the middle first.
    await strip(page).evaluate((el) => el.scrollIntoView({ block: "center" }));
    const box = (await strip(page).boundingBox())!;
    const y = box.y + box.height / 2;
    const x = box.x + box.width / 2;
    await page.mouse.move(x, y);
    // The pointer resting over it does not stop it: it carries on sliding.
    const before = await left(page);
    await page.waitForTimeout(1500);
    expect(await left(page)).not.toBe(before);

    // Drag to the left: the strip follows by the same distance (to the nearest set jump).
    const w = await setWidth(page);
    const start = await left(page);
    await page.mouse.down();
    await page.mouse.move(x - 40, y, { steps: 4 });
    await page.mouse.move(x - 120, y, { steps: 4 });
    const during = await left(page);
    expect(during - start).toBeGreaterThan(100);
    expect(during - start).toBeLessThan(140);
    // A fast flick, then let go: it keeps going a little by momentum.
    await page.mouse.move(x - 260, y, { steps: 3 });
    const beforeUp = await left(page);
    await page.mouse.up();
    await page.waitForTimeout(500);
    const after = await left(page);
    // (the position may have jumped back by one set width on the way: compare modulo a set)
    const gone = (((after - beforeUp) % w) + w) % w;
    expect(gone).toBeGreaterThan(15);
    expect(after).toBeGreaterThanOrEqual(w - 1);
    expect(after).toBeLessThan(2 * w + 1);

    // After the let-go it drifts by itself again (the flick has slowed down to nothing).
    await page.waitForTimeout(2500);
    const resumedFrom = await left(page);
    await page.waitForTimeout(1500);
    expect(await left(page)).not.toBe(resumedFrom);

    // A drag to the right (backwards) works too, and never opens the tile under the pointer.
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 150, y, { steps: 6 });
    await page.mouse.up();
    await expect(page).toHaveURL(/\/accueil$/);
  });

  test.describe("with a finger", () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

    test("a finger takes hold of the strip: it follows, and glides on with momentum after the let-go, then drifts again", async ({
      page,
    }) => {
      await newAccount(page, "strip4");
      await page.goto("/accueil");
      const box = (await strip(page).boundingBox())!;
      const y = box.y + box.height / 2;
      const x = box.x + box.width * 0.8;
      const cdp = await page.context().newCDPSession(page);
      const touch = (type: "touchStart" | "touchMove" | "touchEnd", at?: number) =>
        cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x: at!, y, id: 1 }],
        });
      const w = await setWidth(page);
      const mod = (n: number) => ((n % w) + w) % w;

      const start = await left(page);
      await touch("touchStart", x);
      for (let i = 1; i <= 8; i++) {
        await touch("touchMove", x - i * 20);
        await page.waitForTimeout(16);
      }
      // While the finger is down, the strip follows it (to the left: the strip scrolls forward by about as much).
      const held = mod((await left(page)) - start);
      expect(held).toBeGreaterThan(110);
      expect(held).toBeLessThan(220);

      // Let go while moving fast: it glides on by itself, slowing down.
      await touch("touchEnd");
      const released = await left(page);
      await page.waitForTimeout(500);
      const glided = mod((await left(page)) - released);
      expect(glided).toBeGreaterThan(40);
      // ... and once the momentum is spent, the drift takes over again.
      await page.waitForTimeout(3500);
      const settled = await left(page);
      await page.waitForTimeout(1200);
      expect(mod((await left(page)) - settled)).toBeGreaterThan(20);
    });

    test("a tap on a tile still opens it", async ({ page }) => {
      await newAccount(page, "strip5");
      await page.goto("/accueil");
      // The strip is moving: tap the middle of whichever tile (real or look-alike) is on the screen right now.
      const at = await strip(page).evaluate((el) => {
        const view = el.getBoundingClientRect();
        for (const a of el.querySelectorAll<HTMLAnchorElement>("a[href]")) {
          const r = a.getBoundingClientRect();
          const cx = r.x + r.width / 2;
          if (cx > view.x + 40 && cx < view.x + view.width - 40) {
            return { x: cx, y: r.y + r.height / 2, href: a.getAttribute("href")! };
          }
        }
        return null;
      });
      expect(at).not.toBeNull();
      await page.touchscreen.tap(at!.x, at!.y);
      await expect(page).toHaveURL(new RegExp(`${at!.href.replace(/[#/]/g, "\\$&")}$`));
    });
  });

  test("with reduced motion it never moves by itself, but it can still be scrolled", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });
    await newAccount(page, "strip3");
    await page.goto("/accueil");
    await expect(strip(page)).toBeVisible();
    const a = await left(page);
    await page.waitForTimeout(1500);
    expect(await left(page)).toBe(a);
    // By hand (wheel sideways), it moves.
    const box = (await strip(page).boundingBox())!;
    await page.mouse.move(box.x + 60, box.y + 60);
    await page.mouse.wheel(80, 0);
    await expect.poll(() => left(page)).not.toBe(a);
  });
});
