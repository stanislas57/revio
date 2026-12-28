import type { TileHue } from "@/modules/academic/domain/subject-look";

/**
 * The public pages' subject tiles, in two calm tones (D-114): lavender and white, the same violet text. The app keeps
 * its four hues (`tileHue`); here, fewer colours so the movement carries the page. The text reaches 4.5:1.
 */
const CALM_HUES: readonly TileHue[] = [
  { bg: "#f3eeff", fg: "#4a17a8", bgDark: "#2a1f55", fgDark: "#cdb8ff" },
  { bg: "#ffffff", fg: "#4a17a8", bgDark: "#221a40", fgDark: "#cdb8ff" },
];

export function calmHue(index: number): TileHue {
  return CALM_HUES[index % CALM_HUES.length]!;
}

/** Bars of the example chart: soft violets, the highlighted subject in the brand violet. */
export const CALM_BAR = ["#c9b6f5", "#b39ae8"] as const;
