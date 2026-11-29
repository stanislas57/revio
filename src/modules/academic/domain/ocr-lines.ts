/**
 * Turns the words an OCR found on a picture into lines of text the document parser can read.
 *
 * The OCR reads a table column by column: all the subject names, then all the grades. Revio needs the name and
 * its grade on the same line, so the words are put back together by their position on the page: words at the
 * same height form one line, read from left to right.
 */

export type OcrWord = { text: string; confidence: number; x0: number; y0: number; x1: number; y1: number };

/** Below this confidence (0-100) a word is mostly noise: shadows, stains, the edge of the sheet. */
const MIN_CONFIDENCE = 25;

/** Letters an OCR often reads in place of digits, fixed only inside what is clearly a number ("1O,5", "/2O"). */
const DIGIT_LOOKALIKES: Record<string, string> = { O: "0", o: "0", D: "0", l: "1", I: "1", "|": "1" };

export function fixDigits(word: string): string {
  // The level of a language: « LVI » and « LVl » are « LV1 ».
  if (/^LV[Il|]$/.test(word)) return "LV1";
  if (!/\d/.test(word) || !/^[\d.,/OoDlI|]+$/.test(word)) return word;
  return word.replace(/[OoDlI|]/g, (c) => DIGIT_LOOKALIKES[c] ?? c);
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

export function wordsToLines(words: OcrWord[]): string {
  const kept = words
    .map((w) => ({ ...w, text: w.text.trim() }))
    .filter((w) => w.text && w.confidence >= MIN_CONFIDENCE && w.y1 > w.y0 && w.x1 > w.x0);
  if (kept.length === 0) return "";
  const height = median(kept.map((w) => w.y1 - w.y0));
  const centre = (w: OcrWord) => (w.y0 + w.y1) / 2;

  const lines: { y: number; words: OcrWord[] }[] = [];
  for (const w of [...kept].sort((a, b) => centre(a) - centre(b))) {
    const line = lines.at(-1);
    // Same line when the centres are closer than half a line height.
    if (line && Math.abs(centre(w) - line.y) <= height / 2) {
      line.words.push(w);
      line.y = line.words.reduce((sum, x) => sum + centre(x), 0) / line.words.length;
    } else {
      lines.push({ y: centre(w), words: [w] });
    }
  }
  return lines
    .map((l) =>
      l.words
        .sort((a, b) => a.x0 - b.x0)
        .map((w) => fixDigits(w.text))
        .join(" "),
    )
    .join("\n");
}
