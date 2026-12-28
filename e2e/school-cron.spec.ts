import { expect, test } from "@playwright/test";
import { newAccount } from "./support/new-account";

// The scheduled sync of school grades, app closed (D-112). No Pronote / École Directe server is reachable in tests:
// the links made by the fake server hold credentials the app cannot open, so a run must mark them « reconnect » and
// then leave them alone (no retry that could lock an account). Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");
test.describe.configure({ mode: "serial" });

const FAKE_URL = process.env.E2E_FAKE_SUPABASE_URL ?? "http://127.0.0.1:54399";
const SECRET = process.env.E2E_CRON_SECRET ?? "";

test("the scheduled route refuses a call without the right code", async ({ request }) => {
  expect((await request.post("/api/cron/school-sync")).status()).toBe(401);
  const wrong = await request.post("/api/cron/school-sync", { headers: { authorization: "Bearer nope" } });
  expect(wrong.status()).toBe(401);
  expect((await request.get("/api/cron/school-sync")).status()).toBe(405);
});

test("a run reads the due links, marks refused ones « reconnect », and skips them next time", async ({
  page,
  request,
}, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough: both projects share the fake server");
  test.setTimeout(90_000);
  const username = await newAccount(page, "crn");
  for (const provider of ["pronote", "ecoledirecte"]) {
    const res = await fetch(`${FAKE_URL}/__test/pronote-link`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, provider }),
    });
    expect(res.ok).toBe(true);
  }
  const call = () =>
    request.post("/api/cron/school-sync", { headers: { authorization: `Bearer ${SECRET}` } });

  // Other tests may have left links too: this account's two are among those taken.
  const first = await call();
  expect(first.status()).toBe(200);
  const run = await first.json();
  expect(run.taken).toBeGreaterThanOrEqual(2);
  expect(run.failed).toBeGreaterThanOrEqual(2);
  expect(Object.keys(run).sort()).toEqual(["failed", "postponed", "synced", "taken"]);

  // The person sees why, on both cards; the grades already there stay.
  await page.goto("/notes/pronote");
  await expect(page.getByRole("region", { name: "Pronote est connecté" })).toContainText(
    "toutes les heures, même quand l'application est fermée",
  );
  await expect(page.getByRole("region", { name: "Pronote est connecté" }).getByRole("alert")).toHaveText(
    /a expiré\. Déconnecte puis reconnecte ton compte\./,
  );
  await page.goto("/notes/ecoledirecte");
  await expect(
    page.getByRole("region", { name: "École Directe est connecté" }).getByRole("alert"),
  ).toHaveText(/a expiré\. Déconnecte puis reconnecte ton compte\./);
  await page.goto("/notes/matieres");
  await expect(page.getByText("Physique-chimie")).toHaveCount(1);

  const state = async () =>
    (
      await (
        await fetch(`${FAKE_URL}/__test/school-links`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ username }),
        })
      ).json()
    ).links as { provider: string; needs_relink: boolean; claimed: boolean }[];
  expect(await state()).toEqual([
    expect.objectContaining({ provider: "ecoledirecte", needs_relink: true, claimed: false }),
    expect.objectContaining({ provider: "pronote", needs_relink: true, claimed: false }),
  ]);

  // Marked « reconnect »: the next run leaves them alone (not taken, so not claimed either).
  expect((await call()).status()).toBe(200);
  expect((await state()).every((l) => l.needs_relink && !l.claimed)).toBe(true);
});
