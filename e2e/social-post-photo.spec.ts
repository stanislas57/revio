import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";
import { befriend, publishSession } from "./support/social";

// The end-of-session photo (D-109): friends only, 24 hours, report and delete. Connected scenario: see docs/E2E.md.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

/** A 1600×1200 JPEG drawn by the browser: a « desk » made of shapes. */
async function deskPicture(page: Page): Promise<Buffer> {
  const url = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 1200;
    const g = c.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 1600, 1200);
    grad.addColorStop(0, "#d9c3a5");
    grad.addColorStop(1, "#8a6a4a");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1600, 1200);
    g.fillStyle = "#fffdf5";
    g.fillRect(300, 260, 700, 520);
    g.fillStyle = "#7b2ff7";
    g.fillRect(1100, 300, 260, 360);
    g.fillStyle = "#c6f432";
    g.beginPath();
    g.arc(1250, 900, 120, 0, Math.PI * 2);
    g.fill();
    return c.toDataURL("image/jpeg", 0.9);
  });
  return Buffer.from(url.split(",")[1]!, "base64");
}

test("photo: added on the summary, seen by a friend for 24 h, reported by them, deleted by its author", async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const open = async () => (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const a = await open();
  const b = await open();
  const c = await open();
  const alice = await newAccount(a, "pha");
  const bob = await newAccount(b, "phb");
  await newAccount(c, "phc");
  await befriend(a, b, bob);

  await publishSession(a, alice);
  const composer = a.getByRole("region", { name: "Ajouter une photo à ta séance" });
  await composer.getByLabel("Ajouter une photo de ta séance").setInputFiles({
    name: "bureau.jpg",
    mimeType: "image/jpeg",
    buffer: await deskPicture(a),
  });
  await expect(composer.getByRole("img", { name: "Aperçu de ta photo" })).toBeVisible();
  await composer.getByLabel("Légende (facultatif)").fill("Chapitre 4 bouclé");
  await composer.getByRole("button", { name: "Publier pour mes amis" }).click();
  await expect(a.getByText("Photo publiée pour tes amis, pendant 24 h.")).toBeVisible();
  await expect(composer).toBeHidden();

  // Bob, a friend, sees it on the post, resized to 1080 px, with its time left and its caption.
  await b.goto("/social");
  const post = b.getByRole("region", { name: "Fil d'activité" }).getByRole("article");
  const photo = post.getByRole("img", { name: /^Photo de fin de séance de / });
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1080);
  await expect(post).toContainText(/encore (24|23) h/);
  await expect(post).toContainText("Chapitre 4 bouclé");

  // The picture itself is refused to a stranger (RLS) and to someone signed out.
  const src = await photo.getAttribute("src");
  expect((await c.request.get(src!)).status()).toBe(404);
  const anon = await browser.newContext();
  expect((await anon.request.get(src!, { maxRedirects: 0 })).status()).not.toBe(200);
  await anon.close();

  // Bob reports it: it disappears for him at once.
  await post.getByRole("button", { name: /^Options de la photo de / }).click();
  await b.getByRole("menuitem", { name: "Signaler la photo" }).click();
  await expect(b.getByText("Signalée : tu ne verras plus cette photo.")).toBeVisible();
  await expect(post.getByRole("img", { name: /^Photo de fin de séance de / })).toHaveCount(0);
  await expect(post).toContainText("Séance terminée");

  // Alice still sees it and deletes it; the post stays.
  await a.goto("/social");
  const mine = a.getByRole("region", { name: "Fil d'activité" }).getByRole("article");
  await expect(mine.getByRole("img", { name: "Ta photo de fin de séance" })).toBeVisible();
  await mine.getByRole("button", { name: "Options de ta photo" }).click();
  await a.getByRole("menuitem", { name: "Supprimer la photo" }).click();
  await expect(a.getByText("Photo supprimée.")).toBeVisible();
  await expect(mine.getByRole("img", { name: "Ta photo de fin de séance" })).toHaveCount(0);
  // Without its photo, one's own post is the small card (D-139).
  await expect(mine).toContainText("Toi · 30 min");
});
