/**
 * Reading of the text in pictures (photos, scans), IN THE BROWSER: the picture never leaves the device.
 * The OCR engine (tesseract.js) and its French data are served by Revio itself (public/ocr, copied from
 * node_modules by scripts/copy-ocr-assets.mjs): no request goes to another site.
 */
import { wordsToLines, type OcrWord } from "./ocr-lines";

/** Long side of the picture given to the OCR: enough for a printed A4 page, far quicker than a raw photo. */
const MAX_SIDE = 2600;
/** A small picture (a screenshot of a few lines) is enlarged: the OCR reads letters about 30 px tall best. */
const MIN_SIDE = 1600;

export type OcrProgress = (page: number, pages: number) => void;

/** Copies a picture to a canvas at a size the OCR reads well. */
export function toCanvas(source: CanvasImageSource & { width: number; height: number }): HTMLCanvasElement {
  const long = Math.max(source.width, source.height);
  const scale = long > MAX_SIDE ? MAX_SIDE / long : long < MIN_SIDE ? Math.min(2, MIN_SIDE / long) : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(source.width * scale);
  canvas.height = Math.round(source.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.fillStyle = "#fff"; // transparent PNG: white paper rather than black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Text of each page, put back into lines (see ocr-lines.ts). Pages are given one by one to save memory. */
export async function ocrPages(
  pages: number,
  getPage: (index: number) => Promise<HTMLCanvasElement>,
  onProgress?: OcrProgress,
): Promise<string> {
  const { createWorker, OEM } = await import("tesseract.js");
  const base = `${window.location.origin}/ocr`;
  const worker = await createWorker("fra", OEM.LSTM_ONLY, {
    workerPath: `${base}/worker.min.js`,
    corePath: base,
    langPath: base,
    workerBlobURL: false,
  });
  try {
    const texts: string[] = [];
    for (let i = 0; i < pages; i++) {
      onProgress?.(i + 1, pages);
      const canvas = await getPage(i);
      // rotateAuto straightens a slightly tilted photo, so that a line stays at one height.
      const { data } = await worker.recognize(canvas, { rotateAuto: true }, { blocks: true, text: false });
      const words: OcrWord[] = (data.blocks ?? []).flatMap((b) =>
        b.paragraphs.flatMap((p) =>
          p.lines.flatMap((l) => l.words.map((w) => ({ text: w.text, confidence: w.confidence, ...w.bbox }))),
        ),
      );
      texts.push(wordsToLines(words));
      canvas.width = 0; // frees the picture's memory at once (phones)
    }
    return texts.join("\n").trim();
  } finally {
    await worker.terminate();
  }
}
