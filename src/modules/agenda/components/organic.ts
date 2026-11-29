/**
 * The irregular corners of the design's cards and blobs. Each card takes the next one in the list, so neighbours do
 * not look alike (the design never repeats the same corners twice in a row).
 */
const CARD_RADII = [
  "18px 26px 20px 24px / 22px 18px 26px 20px",
  "26px 18px 24px 20px / 20px 26px 18px 24px",
  "22px 22px 28px 16px / 18px 24px 22px 26px",
  "24px 18px 22px 20px / 18px 24px 20px 22px",
  "28px 20px 26px 22px / 22px 28px 20px 26px",
] as const;

const BLOB_RADII = [
  "58% 42% 50% 50% / 46% 56% 44% 54%",
  "44% 56% 48% 52% / 54% 44% 56% 46%",
  "52% 48% 42% 58% / 48% 52% 50% 50%",
  "56% 44% 54% 46% / 44% 56% 46% 54%",
  "48% 52% 58% 42% / 52% 46% 54% 48%",
  "55% 45% 52% 48% / 48% 54% 46% 52%",
] as const;

const CHIP_RADII = [
  "22px 16px 20px 18px / 18px 22px 16px 20px",
  "16px 22px 18px 20px / 22px 16px 20px 18px",
  "20px 18px 22px 16px / 16px 20px 18px 22px",
  "18px 20px 16px 22px / 20px 18px 22px 16px",
  "24px 16px 22px 18px / 18px 24px 16px 22px",
] as const;

const pick = <T>(list: readonly T[], n: number): T => list[Math.abs(n) % list.length]!;

/** `style` for the n-th card. */
export const cardRadius = (n: number) => ({ borderRadius: pick(CARD_RADII, n) });
/** `style` for the n-th round blob (a day number, a date). */
export const blobRadius = (n: number) => ({ borderRadius: pick(BLOB_RADII, n) });
/** `style` for the n-th chip of the day strip. */
export const chipRadius = (n: number) => ({ borderRadius: pick(CHIP_RADII, n) });
