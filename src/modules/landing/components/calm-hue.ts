import type { TileHue } from "@/modules/academic/domain/subject-look";

/**
 * The public pages' subject tiles, in two calm tones (D-114): lavender and white, the same violet text. The app keeps
 * its four hues (`tileHue`); here, fewer colours so the movement carries the page. The text reaches 4.5:1.
 */
const CALM_HUES: readonly TileHue[] = [
  { bg: "#edf6f2", fg: "#0b4c46", bgDark: "#0b3b35", fgDark: "#a9dcc9" },
  { bg: "#ffffff", fg: "#0b4c46", bgDark: "#0b2b28", fgDark: "#a9dcc9" },
];

export function calmHue(index: number): TileHue {
  return CALM_HUES[index % CALM_HUES.length]!;
}

/** Bars of the example chart: soft violets, the highlighted subject in the brand violet. */
export const CALM_BAR = ["#b5dccd", "#8fcbb6"] as const;
