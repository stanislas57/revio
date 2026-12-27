/**
 * The page background of the app (D-90): white at the top drifting to a barely perceptible blue at the bottom, and
 * the dark theme drifting to a deep blue. Same values as `body:has([data-app-shell])` in globals.css: change both together.
 */
export const PAGE_BACKGROUND = {
  light: { top: "#ffffff", bottom: "#eef5ff", text: "#1a1030", muted: "#574e6b", brandText: "#5b1bc4" },
  dark: { top: "#14141e", bottom: "#101a30", text: "#f4f2fb", muted: "#a09eb3", brandText: "#a99bff" },
} as const;

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** WCAG 2 contrast ratio, rounded down to 2 decimals (never rounded up into a pass). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.floor(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}
