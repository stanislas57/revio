import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";

// Connected scenario: `npm run test:e2e:connected`.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

/** A one-page PDF with a text layer (hand-made, no library): enough for the text reader. */
function pdfWithLines(lines: string[]): Buffer {
  const text = lines.map((l, i) => `BT /F1 12 Tf 50 ${750 - i * 20} Td (${l}) Tj ET`).join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) out += `${String(off).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, "latin1");
}

test("a transcript PDF is read, checked by the user, then imported without being stored", async ({
  page,
}) => {
  await newAccount(page, "doc");
  await page.goto("/notes/importer");
  await page.getByLabel(/^Document/).setInputFiles({
    name: "releve.pdf",
    mimeType: "application/pdf",
    buffer: pdfWithLines([
      "Releve de notes",
      "Mathematiques coef 4 14,5",
      "Anglais coef 2 12",
      "Moyenne generale 13,6",
    ]),
  });
  await page.getByRole("button", { name: "Analyser le document" }).click();

  await expect(page.getByText("Vérifie les 2 lignes proposées")).toBeVisible();
  // Spelling completed from Revio's repertoire of subjects.
  await expect(page.locator("#name-0")).toHaveValue("Mathématiques");
  // The user corrects a line before importing.
  await page.locator("#coef-0").fill("5");
  await page.getByRole("button", { name: /^Ajouter (la matière|les \d+ matières)$/ }).click();
  await expect(page.getByText("2 matières et 2 notes ajoutées.")).toBeVisible();

  await page.goto("/notes/matieres");
  await expect(page.getByText("Mathématiques").first()).toBeVisible();
  await expect(page.getByText("Anglais").first()).toBeVisible();
});

test("pasted text and a CSV work; an unchecked line is not imported; a second import does not duplicate", async ({
  page,
}) => {
  await newAccount(page, "csv");
  await page.goto("/notes/importer");
  await page.getByLabel(/^Document/).setInputFiles({
    name: "matieres.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("Matière;Coef;Note\nPhilosophie;3;13,5\nEPS;1;17\n", "utf8"),
  });
  await page.getByRole("button", { name: "Analyser le document" }).click();
  await page.getByRole("checkbox", { name: "Importer Éducation physique et sportive" }).uncheck();
  await page.getByRole("button", { name: /^Ajouter (la matière|les \d+ matières)$/ }).click();
  await expect(page.getByText("1 matière et 1 note ajoutées.")).toBeVisible();

  await page.getByLabel("Ou colle le texte du document").fill("Philosophie 15");
  await page.getByRole("button", { name: "Analyser le document" }).click();
  await page.getByRole("button", { name: /^Ajouter (la matière|les \d+ matières)$/ }).click();
  await expect(page.getByText("0 matière et 1 note ajoutées.")).toBeVisible();
  await page.goto("/notes/matieres");
  await expect(page.getByRole("link", { name: /^Philosophie/ })).toHaveCount(1);
});

test("a file that is not a document is refused with a clear message", async ({ page }) => {
  await newAccount(page, "bad");
  await page.goto("/notes/importer");
  await page.getByLabel(/^Document/).setInputFiles({
    name: "archive.zip",
    mimeType: "application/zip",
    buffer: Buffer.from([0x50, 0x4b, 3, 4, 0, 0, 0, 0]),
  });
  await page.getByRole("button", { name: "Analyser le document" }).click();
  await expect(page.getByText(/Format non pris en charge/)).toBeVisible();
});

/** A picture of an invented transcript, drawn by the browser itself: no real document is involved. */
async function transcriptPicture(page: Page, type: "png" | "jpeg") {
  await page.setViewportSize({ width: 900, height: 420 });
  await page.setContent(`<body style="margin:40px;font:28px Arial;background:#fff;color:#111">
    <h1 style="font-size:32px">Relevé de notes</h1>
    <table style="font-size:28px;border-collapse:collapse" cellpadding="8">
      <tr><td style="width:420px">Mathématiques</td><td>coef 4</td><td>14,5</td></tr>
      <tr><td>Histoire-géographie</td><td>coef 3</td><td>12</td></tr>
      <tr><td>Anglais</td><td>coef 2</td><td>16</td></tr>
    </table></body>`);
  const picture = await page.screenshot({ type });
  await page.setViewportSize({ width: 1280, height: 720 });
  return picture;
}

/** A scanned page: a PDF whose only content is a JPEG picture, with no text layer. */
function pdfWithPicture(jpeg: Buffer, width: number, height: number): Buffer {
  const parts: Buffer[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (b: Buffer) => {
    parts.push(b);
    length += b.length;
  };
  const draw = `q 595 0 0 ${Math.round((595 * height) / width)} 0 300 cm /Im1 Do Q`;
  const objects: (string | Buffer)[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /XObject << /Im1 5 0 R >> >> >>",
    `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`,
    Buffer.concat([
      Buffer.from(
        `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
        "latin1",
      ),
      jpeg,
      Buffer.from("\nendstream", "latin1"),
    ]),
  ];
  push(Buffer.from("%PDF-1.4\n", "latin1"));
  objects.forEach((o, i) => {
    offsets.push(length);
    push(Buffer.from(`${i + 1} 0 obj\n`, "latin1"));
    push(typeof o === "string" ? Buffer.from(o, "latin1") : o);
    push(Buffer.from("\nendobj\n", "latin1"));
  });
  const xref = length;
  let tail = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) tail += `${String(off).padStart(10, "0")} 00000 n \n`;
  tail += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  push(Buffer.from(tail, "latin1"));
  return Buffer.concat(parts);
}

test("a photo of a transcript is read in the browser and proposed for review", async ({ page }) => {
  test.setTimeout(120_000);
  const picture = await transcriptPicture(page, "png");
  await newAccount(page, "photo");
  await page.goto("/notes/importer");
  const elsewhere: string[] = [];
  page.on("request", (r) => {
    // The page-view counter (path only, D-72) is not the picture.
    if (r.url().endsWith("/rest/v1/rpc/track_page_view")) return;
    if (!r.url().startsWith(new URL(page.url()).origin)) elsewhere.push(r.url());
  });
  await page
    .getByLabel(/^Document/)
    .setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: picture });
  await page.getByRole("button", { name: "Analyser le document" }).click();

  await expect(page.getByText(/Vérifie les 3 lignes proposées/)).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText(/Texte lu sur une image/)).toBeVisible();
  await expect(page.locator("#name-0")).toHaveValue("Mathématiques");
  await expect(page.locator("#coef-0")).toHaveValue("4");
  await expect(page.locator("#grade-0-0")).toHaveValue("14,5");
  await expect(page.locator("#name-1")).toHaveValue("Histoire-géographie");
  await expect(page.locator("#grade-1-0")).toHaveValue("12");
  await expect(page.locator("#grade-2-0")).toHaveValue("16");
  // The OCR engine and its data come from Revio itself; the picture is sent nowhere.
  expect(elsewhere).toEqual([]);
});

test("a scanned PDF (pictures only) is read like a photo", async ({ page }) => {
  test.setTimeout(120_000);
  const jpeg = await transcriptPicture(page, "jpeg");
  await newAccount(page, "scan");
  await page.goto("/notes/importer");
  await page.getByLabel(/^Document/).setInputFiles({
    name: "releve-scanne.pdf",
    mimeType: "application/pdf",
    buffer: pdfWithPicture(jpeg, 900, 420),
  });
  await page.getByRole("button", { name: "Analyser le document" }).click();
  await expect(page.getByText(/Vérifie les 3 lignes proposées/)).toBeVisible({ timeout: 90_000 });
  await expect(page.locator("#name-2")).toHaveValue("Anglais");
  await page.getByRole("button", { name: /^Ajouter (la matière|les \d+ matières)$/ }).click();
  await expect(page.getByText("3 matières et 3 notes ajoutées.")).toBeVisible();
});

test("a picture with no text gets advice instead of the error page", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setContent(`<body style="background:#fff"></body>`);
  const blank = await page.screenshot({ type: "png" });
  await newAccount(page, "blank");
  await page.goto("/notes/importer");
  await page
    .getByLabel(/^Document/)
    .setInputFiles({ name: "vide.png", mimeType: "image/png", buffer: blank });
  await page.getByRole("button", { name: "Analyser le document" }).click();
  await expect(page.getByText(/Aucun texte lisible/)).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText("Une erreur est survenue")).toHaveCount(0);
});

test("a failed request keeps the page and says so", async ({ page }) => {
  await newAccount(page, "offline");
  await page.goto("/notes/importer");
  await page.getByLabel("Ou colle le texte du document").fill("Anglais coef 2 12");
  await page.route("**/notes/importer", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await page.getByRole("button", { name: "Analyser le document" }).click();
  await expect(page.getByText(/L'envoi a échoué/)).toBeVisible();
});
