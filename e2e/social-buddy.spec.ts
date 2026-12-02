import { expect, test, type Browser, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend } from "./support/social";

// Study buddy. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

const open = async (browser: Browser): Promise<Page> =>
  (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();

/** A value for a datetime-local field, in the browser's own time, `hours` from now. */
const inHours = (page: Page, hours: number) =>
  page.evaluate((h) => {
    const d = new Date(Date.now() + h * 3_600_000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  }, hours);

test("propose, accept, fix a meeting, then end the pair", async ({ browser }) => {
  const a = await open(browser);
  const b = await open(browser);
  const alice = await newAccount(a, "bda");
  const bob = await newAccount(b, "bdb");
  await befriend(a, b, bob);

  await a.goto("/social");
  await a.getByText("Plus : groupes, binôme, fiches").click();
  const mine = a.getByRole("region", { name: "Ton binôme" });
  await mine.getByLabel("Proposer un binôme à un ami").selectOption({ label: `@${bob}` });
  await mine.getByRole("button", { name: "Proposer" }).click();
  await expect(mine.getByText(`Proposition envoyée à @${bob}.`)).toBeVisible();

  await b.goto("/social");
  await b.getByText("Plus : groupes, binôme, fiches").click();
  const theirs = b.getByRole("region", { name: "Ton binôme" });
  await expect(theirs).toContainText("même avec des séances privées");
  await theirs.getByRole("button", { name: "Accepter le binôme" }).click();
  await expect(theirs).toContainText("Série à deux · 0 j");
  await expect(theirs).toContainText(`Avec @${alice}.`);

  await theirs.getByText("Rendez-vous et réglages").click();
  await theirs.getByLabel("Date et heure").fill(await inHours(b, 48));
  await theirs.getByLabel("Sur quoi (facultatif)").fill("Chimie");
  await theirs.getByRole("button", { name: "Fixer le rendez-vous" }).click();
  await expect(theirs).toContainText(/Rendez-vous le .+ : Chimie\./);

  await a.reload();
  await a.getByText("Plus : groupes, binôme, fiches").click();
  await expect(mine).toContainText("Chimie");
  await mine.getByText("Rendez-vous et réglages").click();
  a.once("dialog", (d) => void d.accept());
  await mine.getByRole("button", { name: "Arrêter le binôme" }).click();
  await expect(mine.getByLabel("Proposer un binôme à un ami")).toBeVisible();
});
