import { describe, expect, it } from "vitest";
import { fixDigits, fixLetters, wordsToLines, type OcrWord } from "./ocr-lines";

/** An invented word at (x, y), 20 px tall. */
const w = (text: string, x: number, y: number, confidence = 90): OcrWord => ({
  text,
  confidence,
  x0: x,
  y0: y,
  x1: x + text.length * 10,
  y1: y + 20,
});

describe("wordsToLines", () => {
  it("puts a table read column by column back into rows", () => {
    // The OCR gives the names column first, then the grades column.
    const words = [
      w("Mathématiques", 50, 100),
      w("Anglais", 50, 140),
      w("14,5", 400, 102),
      w("12", 400, 141),
      w("coef", 300, 99),
      w("4", 350, 99),
      w("coef", 300, 139),
      w("2", 350, 139),
    ];
    expect(wordsToLines(words)).toBe("Mathématiques coef 4 14,5\nAnglais coef 2 12");
  });

  it("keeps a slightly uneven line together and separates the next one", () => {
    const words = [
      w("Physique", 50, 100),
      w("chimie", 140, 104),
      w("11", 400, 96),
      w("SVT", 50, 125),
      w("9", 400, 127),
    ];
    expect(wordsToLines(words)).toBe("Physique chimie 11\nSVT 9");
  });

  it("drops the noise the OCR is not sure about", () => {
    expect(wordsToLines([w("Histoire", 50, 100), w("~", 200, 100, 10), w("13", 400, 100)])).toBe(
      "Histoire 13",
    );
    expect(wordsToLines([])).toBe("");
  });

  it("fixes letters read in place of digits, only inside numbers", () => {
    expect(fixDigits("1O,5")).toBe("10,5");
    expect(fixDigits("/2O")).toBe("/20");
    expect(fixDigits("l2")).toBe("12");
    expect(fixDigits("Outils")).toBe("Outils");
    expect(fixDigits("LV1")).toBe("LV1");
  });
});

describe("fixDigits for the level of a language", () => {
  it("reads « LVI » and « LVl » as LV1, and leaves a real word alone", () => {
    expect(fixDigits("LVI")).toBe("LV1");
    expect(fixDigits("LVl")).toBe("LV1");
    expect(fixDigits("LVB")).toBe("LVB");
    expect(fixDigits("Lvi")).toBe("Lvi");
  });
});

describe("fixLetters", () => {
  it("fixes a digit read in the middle of a word, only between two letters", () => {
    expect(fixLetters("Phi1osophie")).toBe("Philosophie");
    expect(fixLetters("ANG1AIS")).toBe("ANGLAIS");
    expect(fixLetters("Hist0ire")).toBe("Histoire");
    expect(fixLetters("LV1")).toBe("LV1");
    expect(fixLetters("R1.01")).toBe("R1.01");
    expect(fixLetters("14,5")).toBe("14,5");
  });
});
