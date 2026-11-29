/**
 * Text of a chosen document, read IN THE BROWSER: the file never leaves the device, only its text is sent
 * to be analysed. A photographed transcript easily weighs more than a server request may (about 4.5 MB on
 * Vercel), and such a request fails before any of our code can explain why.
 */

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_PDF_PAGES = 30;
export const MAX_TEXT_CHARS = 200_000;

export type TextFailure = "too_big" | "unsupported" | "scan" | "unreadable";
export type TextResult = { ok: true; text: string } | { ok: false; reason: TextFailure };

export const TEXT_FAILURE_MESSAGES: Record<TextFailure, string> = {
  too_big: `Ce document est trop gros (25 Mo et ${MAX_PDF_PAGES} pages au maximum).`,
  unsupported: "Format non pris en charge. Choisis un PDF avec du texte, un CSV ou un fichier texte.",
  scan: "Ce PDF ne contient pas de texte, seulement des images (scan ou photos). Revio ne sait pas encore lire le texte dans une image : le compresser ou refaire les photos n'y changera rien. Rien n'a été envoyé. Tu peux coller le texte du document ci-dessous, ou saisir tes matières à la main.",
  unreadable: "Impossible de lire ce document. Colle son texte ci-dessous, ou saisis tes matières à la main.",
};

const startsWith = (b: Uint8Array, ascii: string) => [...ascii].every((c, i) => b[i] === c.charCodeAt(0));

/**
 * The type is decided by the content, not by the name or the type the browser announces: a PDF starts with
 * "%PDF"; anything else must be plain text (CSV, TXT) with no NUL byte.
 */
export async function readDocumentText(file: Blob): Promise<TextResult> {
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
      // A scanned or photographed document has pages but no text layer.
      if (clean.replace(/\s/g, "").length < 20) return { ok: false, reason: "scan" };
      return { ok: true, text: clean.slice(0, MAX_TEXT_CHARS) };
    }

    if (bytes.includes(0)) return { ok: false, reason: "unsupported" };
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      text = new TextDecoder("windows-1252").decode(bytes); // old spreadsheet exports
    }
    return { ok: true, text: text.slice(0, MAX_TEXT_CHARS) };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}
