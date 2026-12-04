import { expect, test, type Page } from "@playwright/test";
import { addSubject } from "./support/notes";
import { agendaWeek, parisDatePlus } from "./support/dates";

// The timetable views (week grid, day timeline, month). Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";
const KEY = "local-fake-key";

async function api(
  path: string,
  init: { method?: string; token?: string; body?: unknown; prefer?: string } = {},
) {
  const res = await fetch(`${FAKE_URL}${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: KEY,
      "content-type": "application/json",
      ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
      ...(init.prefer ? { prefer: init.prefer } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${path} → ${res.status} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

const WEEK = agendaWeek();
const MONDAY = WEEK.day(0);
const TUESDAY = WEEK.day(1);
const SUNDAY = WEEK.day(6);

/** A signed-in account with a week of events (see `agendaWeek`) and a test in a few days. */
async function seededAccount(page: Page) {
  const email = `tt-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
  const password = "Test-Orbite-2026!";
  const up = await api("/auth/v1/signup", { method: "POST", body: { email, password } });
  const token = up.access_token as string;
  await api(`/rest/v1/profiles?id=eq.${up.user.id}`, {
    method: "PATCH",
    token,
    body: { username: `tt_${Math.random().toString(36).slice(2, 10)}` },
  });
  await api("/rest/v1/user_education?on_conflict=user_id", {
    method: "POST",
    token,
    body: { onboarding_done: true },
    prefer: "resolution=merge-duplicates",
  });
  const event = (title: string, kind: string, day: string, a: string | null, b: string | null) => ({
    title,
    kind,
    starts_on: day,
    last_on: day,
    start_time: a,
    end_time: b,
    recurrence: "none",
  });
  await api("/rest/v1/calendar_events", {
    method: "POST",
    token,
    body: [
      event("Maths", "class", MONDAY.iso, "08:00", "10:00"),
      event("Philosophie", "class", MONDAY.iso, "10:15", "12:00"),
      event("Révision Chimie", "study", MONDAY.iso, "18:00", "19:30"),
      event("SVT", "class", TUESDAY.iso, "08:00", "09:00"),
    ],
  });
  await api("/rest/v1/exams", {
    method: "POST",
    token,
    body: [{ title: "DS de Maths", exam_on: parisDatePlus(3) }],
  });
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page
    .getByRole("button", { name: /Se connecter/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/accueil/);
}

test("week: cards sit at their time, the cards and the footer add up, a card leads to its day", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await seededAccount(page);
  await page.goto(`/agenda?vue=semaine&date=${MONDAY.iso}`);

  await expect(page.getByRole("heading", { name: "Emploi du temps" })).toBeVisible();
  await expect(page.getByText(`Semaine du ${MONDAY.number} au ${SUNDAY.number} ${WEEK.month}`)).toBeVisible();

  // Summary: real figures only (1 h 30 of revision planned, no session yet so nothing is « révisé »), the free
  // slots Revio found, and the next test with its countdown.
  await expect(page.getByRole("group", { name: "Révision prévue cette semaine" })).toContainText("1 h 30");
  await expect(page.getByRole("group", { name: "Créneaux libres" })).toContainText("Tout planifier");
  await expect(page.getByRole("group", { name: "Prochain contrôle" })).toContainText("DS de Maths");
  await expect(page.getByRole("group", { name: "Prochain contrôle" })).toContainText(
    /Demain|J-\d+|Aujourd'hui/,
  );
  await expect(page.getByText(/4 h 45 de cours · 1 h 30 de révision/)).toBeVisible();

  // Placement: later in the day = lower on the screen; the two Monday classes do not overlap.
  const monday = page.getByRole("list", { name: MONDAY.long, exact: true });
  const top = async (name: RegExp) => (await monday.getByRole("link", { name }).boundingBox())!.y;
  const maths = await top(/Maths/);
  const philo = await top(/Philosophie/);
  const chimie = await top(/Révision Chimie/);
  expect(maths).toBeLessThan(philo);
  expect(philo).toBeLessThan(chimie);
  // The card of a 2 h class is about 2 hours tall (60 px an hour).
  const box = (await monday.getByRole("link", { name: /Maths/ }).boundingBox())!;
  expect(box.height).toBeGreaterThan(100);
  expect(box.height).toBeLessThan(120);

  // A card leads to its day, where the event can be edited.
  await monday.getByRole("link", { name: /Philosophie/ }).click();
  await expect(page).toHaveURL(new RegExp(`vue=jour&date=${MONDAY.iso}`));
  await expect(page.getByRole("button", { name: "Modifier Philosophie" })).toBeVisible();
});

test("day: the week strip, the timeline of the day, and a past day is all done", async ({ page }) => {
  await seededAccount(page);
  await page.goto(`/agenda?vue=jour&date=${MONDAY.iso}`);

  const strip = page.getByRole("navigation", { name: "Jours de la semaine" });
  await expect(strip.getByRole("link")).toHaveCount(7);
  await expect(strip.locator('a[aria-current="date"]')).toContainText("7");
  await strip.getByRole("link", { name: new RegExp(`^mar\\.? ${TUESDAY.date}, 1 élément$`) }).click();
  await expect(page).toHaveURL(new RegExp(`date=${TUESDAY.iso}`));
  await expect(page.getByRole("region", { name: new RegExp(TUESDAY.long) }).getByText("SVT")).toBeVisible();

  // Three timed items on Monday, in time order.
  await page.goto(`/agenda?vue=jour&date=${MONDAY.iso}`);
  const day = page.getByRole("region", { name: new RegExp(MONDAY.long) });
  // toHaveText waits for the page: reading the texts at once can catch it still loading.
  await expect(day.locator("ul > li p.font-heading")).toHaveText(["Maths", "Philosophie", "Révision Chimie"]);
  await expect(day.getByText("08:00 – 10:00 · 2 h")).toBeVisible();
  // Nothing is "in progress" on another day than today.
  await expect(day.getByText("En cours")).toHaveCount(0);
});

test("month: a test day is marked, and « À venir » lists the next tests", async ({ page }) => {
  await seededAccount(page);
  await page.goto("/agenda?vue=mois");
  await expect(page.getByRole("group", { name: "Mois" })).toBeVisible();
  const upcoming = page.getByRole("region", { name: "À venir" });
  await expect(upcoming.getByText("DS de Maths")).toBeVisible();
  await expect(upcoming.getByText(/Demain|J-\d+|Aujourd'hui/)).toBeVisible();
  // The legend names every colour.
  const legend = page.getByRole("list", { name: "Légende" });
  for (const label of ["Série", "Contrôle", "Révision prévue"]) {
    await expect(legend.getByText(label, { exact: true })).toBeVisible();
  }
});

test("mobile: the whole week fits the screen, with every day column inside it and nothing scrolling sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seededAccount(page);
  await page.goto(`/agenda?vue=semaine&date=${MONDAY.iso}`);

  // Seven day columns, all inside the width of the screen (the week is seen as a whole, as in a phone timetable).
  const columns = page.getByRole("list", {
    name: /^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) \d/,
  });
  await expect(columns).toHaveCount(7);
  for (const box of await columns.evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { left: r.left, right: r.right, width: r.width };
    }),
  )) {
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(390);
    expect(box.width).toBeGreaterThan(30);
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
  // A card is still there and leads to its day, where the hours and the place are written.
  await page
    .getByRole("list", { name: new RegExp(`^${MONDAY.long}`) })
    .getByRole("link", { name: /Maths/ })
    .click();
  await expect(page).toHaveURL(new RegExp(`vue=jour&date=${MONDAY.iso}`));
  await page.goBack();

  // The controls keep 44 px targets.
  const small = await page
    .getByRole("navigation", { name: "Navigation de l'agenda" })
    .getByRole("link")
    .evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 44).length);
  expect(small).toBe(0);
});

test("mobile: zoom with the buttons and the slider, the grid then slides sideways, and names are whole", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await seededAccount(page);
  await page.goto(`/agenda?vue=semaine&date=${MONDAY.iso}`);
  const week = page.getByRole("region", { name: "Semaine", exact: true });
  const grid = week.getByTestId("week-grid");
  const value = week.getByTestId("zoom-value");
  await expect(value).toHaveText("0 %");
  expect(await grid.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);

  await week.getByRole("button", { name: "Zoomer", exact: true }).click();
  await expect(value).toHaveText("25 %");
  await week.getByRole("button", { name: "Dézoomer", exact: true }).click();
  await expect(value).toHaveText("0 %");
  await expect(week.getByRole("button", { name: "Dézoomer", exact: true })).toBeDisabled();

  await week.getByRole("slider", { name: "Niveau de zoom" }).fill("100");
  await expect(value).toHaveText("100 %");
  expect(await grid.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
  // Every word of every card is written on one line (no word cut), and the page itself does not scroll sideways.
  const cut = await grid.evaluate((root) => {
    const bad: string[] = [];
    for (const span of root.querySelectorAll("ol li a span.font-heading, ol li a > span:not(.sr-only)")) {
      for (const node of span.childNodes) {
        if (node.nodeType !== 3) continue;
        const text = node.textContent ?? "";
        for (const m of text.matchAll(/[^\s-]+/g)) {
          const r = document.createRange();
          r.setStart(node, m.index ?? 0);
          r.setEnd(node, (m.index ?? 0) + m[0].length);
          if (new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1) bad.push(m[0]);
        }
      }
    }
    return bad;
  });
  expect(cut).toEqual([]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("computer: the same week grid zooms and offers « Lun–Ven » at 1440 px", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await seededAccount(page);
  await page.goto(`/agenda?vue=semaine&date=${MONDAY.iso}`);
  const week = page.getByRole("region", { name: "Semaine", exact: true });
  const grid = week.getByTestId("week-grid");
  await expect(week.getByTestId("zoom-value")).toHaveText("0 %");
  expect(await grid.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  for (let i = 0; i < 4; i++) await week.getByRole("button", { name: "Zoomer", exact: true }).click();
  await expect(week.getByTestId("zoom-value")).toHaveText("100 %");
  expect(await grid.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
  await week.getByText("Lun–Ven", { exact: true }).click();
  await expect(week.getByRole("list", { name: /^samedi \d/ })).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test("mobile: two fingers zoom the week (Chromium touch events)", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "the touch events are sent through the Chrome protocol");
  await page.setViewportSize({ width: 390, height: 844 });
  await seededAccount(page);
  await page.goto(`/agenda?vue=semaine&date=${MONDAY.iso}`);
  const week = page.getByRole("region", { name: "Semaine", exact: true });
  const grid = week.getByTestId("week-grid");
  await grid.scrollIntoViewIfNeeded();
  const box = (await grid.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = Math.min(box.y + 150, 700);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: { x: number; id: number }[]) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map((p) => ({ x: p.x, y, id: p.id })),
    });
  await touch("touchStart", [
    { x: x - 30, id: 1 },
    { x: x + 30, id: 2 },
  ]);
  for (let i = 1; i <= 6; i++) {
    await touch("touchMove", [
      { x: x - 30 - i * 10, id: 1 },
      { x: x + 30 + i * 10, id: 2 },
    ]);
  }
  await touch("touchEnd", []);
  await expect(week.getByTestId("zoom-value")).not.toHaveText("0 %");
});

test("mobile: « Lun–Ven » hides the week-end, says so, and the choice is kept on the device", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seededAccount(page);
  await page.goto(`/agenda?vue=semaine&date=${MONDAY.iso}`);
  const week = page.getByRole("region", { name: "Semaine", exact: true });
  await expect(week.getByRole("list", { name: /^samedi \d/ })).toHaveCount(1);
  await week.getByText("Lun–Ven", { exact: true }).click();
  await expect(week.getByRole("list", { name: /^samedi \d/ })).toHaveCount(0);
  await expect(week.getByRole("list", { name: /^vendredi \d/ })).toHaveCount(1);
  await page.reload();
  await expect(week.getByRole("list", { name: /^samedi \d/ })).toHaveCount(0);
  await expect(week.getByRole("radio", { name: "Lun–Ven" })).toBeChecked();
  await week.getByText("Semaine entière", { exact: true }).click();
  await expect(week.getByRole("list", { name: /^dimanche \d/ })).toHaveCount(1);
});

test("edit an event with nothing to type: hours by slider (keyboard too), day by calendar, subject by pills (D-53)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await seededAccount(page);
  await addSubject(page, "Anglais", "3");
  await page.goto(`/agenda?vue=jour&date=${MONDAY.iso}`);
  await page.getByRole("button", { name: "Modifier Maths" }).click();

  // The sliders show the current hours, are 44 px high, announce their value and move by a quarter of an hour.
  // The form of the event being edited (the « Ajouter » form of the page is folded and has no « Enregistrer »).
  const edit = page.locator("form", { has: page.getByRole("button", { name: "Enregistrer" }) });
  const readout = edit.locator("output").first();
  await expect(readout).toContainText("8 h");
  await expect(readout).toContainText("10 h");
  const start = edit.getByLabel("Début", { exact: true });
  expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(start).toHaveAttribute("aria-valuetext", "8 h");
  await start.focus();
  await page.keyboard.press("ArrowRight");
  await expect(start).toHaveAttribute("aria-valuetext", "8 h 15");
  await expect(readout).toContainText("8 h 15");
  // The end cannot go before the start: pulled to 8 h 30, the start follows.
  await edit.getByLabel("Fin", { exact: true }).fill("510");
  await expect(start).toHaveAttribute("aria-valuetext", "8 h 15");
  await expect(edit.getByLabel("Fin", { exact: true })).toHaveAttribute("aria-valuetext", "8 h 30");
  await edit.getByLabel("Fin", { exact: true }).fill("600");

  // Subject by pills, day by the calendar: no field to type in but the optional name and place.
  await edit.getByRole("radio", { name: "Anglais" }).check({ force: true });
  await edit
    .getByRole("radio", { name: new RegExp(`^mardi ${TUESDAY.number} ${WEEK.month}`) })
    .check({ force: true });
  await page.getByRole("button", { name: "Enregistrer" }).click();
  // The form closes once saved: navigating earlier would cut the save short.
  await expect(edit).toHaveCount(0);

  // The event moved to Tuesday, a quarter of an hour later; the title is untouched.
  await page.goto(`/agenda?vue=jour&date=${TUESDAY.iso}`);
  await expect(page.getByText("Maths").first()).toBeVisible();
  await expect(page.getByText("08:15").first()).toBeVisible();
  await page.goto(`/agenda?vue=jour&date=${MONDAY.iso}`);
  await expect(page.getByText("Rien de prévu.")).not.toBeVisible();
});

test("« Planning de révision » sits under « Ajouter à l'agenda »", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await seededAccount(page);
  await page.goto(`/agenda?vue=semaine&date=${MONDAY.iso}`);
  const addTitle = page.getByText("Ajouter à l'agenda", { exact: true }).first();
  const planTitle = page.getByText("Planning de révision", { exact: true });
  // boundingBox does not wait for the page to be there.
  await expect(addTitle).toBeVisible();
  await expect(planTitle).toBeVisible();
  expect((await planTitle.boundingBox())!.y).toBeGreaterThan((await addTitle.boundingBox())!.y);
});

test("week: « Tout planifier » plans the suggested slots, and a place shows on the card", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await seededAccount(page);

  // A place is typed when the event is edited, and written on its card in the day, then in the week.
  await page.goto(`/agenda?vue=jour&date=${MONDAY.iso}`);
  const day = page.getByRole("region", { name: new RegExp(MONDAY.long) });
  await day.getByRole("button", { name: "Modifier Maths" }).click();
  await day.getByLabel("Lieu (facultatif)").fill("Salle A14");
  await day.getByRole("button", { name: "Enregistrer" }).click();
  await expect(day.getByText("Salle A14").first()).toBeVisible();
  await page.goto(`/agenda?vue=semaine&date=${MONDAY.iso}`);
  const monday = page.getByRole("list", { name: MONDAY.long, exact: true });
  await expect(monday.getByRole("link", { name: /Maths.*Salle A14/ })).toBeVisible();

  // The free slots Revio found are planned in one press: 3 × 45 minutes more revision.
  const planned = page.getByRole("group", { name: "Révision prévue cette semaine" });
  await expect(planned).toContainText("1 h 30");
  const free = page.getByRole("group", { name: "Créneaux libres" });
  await expect(free).toContainText("3 créneaux libres");
  await free.getByRole("button", { name: /Tout planifier/ }).click();
  await expect(planned).toContainText("3 h 45");
});
