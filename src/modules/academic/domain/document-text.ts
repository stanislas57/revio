/**
 * Text of a chosen document, read IN THE BROWSER: the file never leaves the device, only its text is sent
 * to be analysed. A photographed transcript easily weighs more than a server request may (about 4.5 MB on
 * Vercel), and such a request fails before any of our code can explain why.
 *
 * Photos, scans and PDFs made of pictures go through the OCR (document-ocr.ts), also in the browser.
 */
import type { OcrProgress } from "./document-ocr";

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_PDF_PAGES = 30;
/** Reading a page of pictures takes several seconds: beyond this, the wait is no longer reasonable. */
export const MAX_OCR_PAGES = 10;
export const MAX_TEXT_CHARS = 200_000;

export type TextFailure =
  "too_big" | "too_many_pictures" | "unsupported" | "image_format" | "no_text" | "unreadable";
export type TextResult =
  { ok: true; text: string; fromPicture: boolean } | { ok: false; reason: TextFailure };

export const TEXT_FAILURE_MESSAGES: Record<TextFailure, string> = {
  too_big: `Ce document est trop gros (25 Mo et ${MAX_PDF_PAGES} pages au maximum).`,
  too_many_pictures: `Ce PDF est fait d'images et compte plus de ${MAX_OCR_PAGES} pages : leur lecture serait trop longue. Garde seulement les pages de notes, ou importe-les en plusieurs fois.`,
  unsupported:
    "Format non pris en charge. Choisis un PDF, une photo (JPEG, PNG, WebP), un CSV ou un fichier texte.",
  image_format:
    "Ton navigateur ne sait pas ouvrir ce format d'image (souvent HEIC, celui des iPhone). Choisis une photo en JPEG ou PNG, ou fais une capture d'écran du document.",
  no_text:
    "Aucun texte lisible sur ce document. Reprends la photo bien à plat, de face, nette et bien éclairée, ou colle le texte ci-dessous.",
  unreadable: "Impossible de lire ce document. Colle son texte ci-dessous, ou saisis tes matières à la main.",
};

const startsWith = (b: Uint8Array, ascii: string, at = 0) =>
  [...ascii].every((c, i) => b[at + i] === c.charCodeAt(0));

/** Picture formats, recognised by their first bytes. */
function pictureKind(b: Uint8Array): "image" | "heic" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image"; // JPEG
  if (b[0] === 0x89 && startsWith(b, "PNG", 1)) return "image";
  if (startsWith(b, "RIFF") && startsWith(b, "WEBP", 8)) return "image";
  if (startsWith(b, "GIF8") || startsWith(b, "BM")) return "image";
  if (
    startsWith(b, "ftyp", 4) &&
    /^(heic|heix|hevc|mif1|msf1|avif)$/.test(String.fromCharCode(...b.slice(8, 12)))
  )
    return "heic"; // HEIC or AVIF: opened only by some browsers
  return null;
}

/** Enough letters to be a document, not three specks of dust read as "a". */
const hasText = (s: string) => (s.match(/[A-Za-zÀ-ÿ]{2,}/g) ?? []).length >= 3;

/**
 * The type is decided by the content, not by the name or the type the browser announces: a PDF starts with
 * "%PDF", a picture with its own signature; anything else must be plain text (CSV, TXT) with no NUL byte.
 */
export async function readDocumentText(file: Blob, onProgress?: OcrProgress): Promise<TextResult> {
  if (file.size > MAX_FILE_BYTES) return { ok: false, reason: "too_big" };
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length === 0) return { ok: false, reason: "unreadable" };

    if (startsWith(bytes, "%PDF")) {
      // Loaded only when a PDF is chosen: the library is heavy.
      const { extractText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(bytes);
      if (pdf.numPages > MAX_PDF_PAGES) return { ok: false, reason: "too_big" };
      const { text } = await extractText(pdf, { mergePages: true });
      const clean = text.trim();
      if (clean.replace(/\s/g, "").length >= 20) {
        return { ok: true, text: clean.slice(0, MAX_TEXT_CHARS), fromPicture: false };
      }
      // A scanned or photographed document has pages but no text layer: its pages are read as pictures.
      if (pdf.numPages > MAX_OCR_PAGES) return { ok: false, reason: "too_many_pictures" };
      const { ocrPages, toCanvas } = await import("./document-ocr");
      const read = await ocrPages(
        pdf.numPages,
        async (i) => {
          const page = await pdf.getPage(i + 1);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: Math.min(4, 2600 / Math.max(base.width, base.height)) });
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          await page.render({ canvas, viewport }).promise;
          return toCanvas(canvas);
        },
        onProgress,
      );
      return hasText(read)
        ? { ok: true, text: read.slice(0, MAX_TEXT_CHARS), fromPicture: true }
        : { ok: false, reason: "no_text" };
    }

    const kind = pictureKind(bytes);
    if (kind) {
      let bitmap: ImageBitmap;
      try {
        bitmap = await createImageBitmap(file);
      } catch {
        return { ok: false, reason: kind === "heic" ? "image_format" : "unreadable" };
      }
      const { ocrPages, toCanvas } = await import("./document-ocr");
      const read = await ocrPages(1, async () => toCanvas(bitmap), onProgress);
      bitmap.close();
      return hasText(read)
        ? { ok: true, text: read.slice(0, MAX_TEXT_CHARS), fromPicture: true }
        : { ok: false, reason: "no_text" };
    }

    if (bytes.includes(0)) return { ok: false, reason: "unsupported" };
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      text = new TextDecoder("windows-1252").decode(bytes); // old spreadsheet exports
    }
    return { ok: true, text: text.slice(0, MAX_TEXT_CHARS), fromPicture: false };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}
