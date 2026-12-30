/**
 * The page background of the app (D-90): white at the top drifting to a barely perceptible blue at the bottom, and
 * the dark theme drifting to a deep blue. Same values as `body:has([data-app-shell])` in globals.css: change both together.
 */
export const PAGE_BACKGROUND = {
  light: { top: "#ffffff", bottom: "#eef7f4", text: "#0a3734", muted: "#3e6965", brandText: "#0d6150" },
  dark: { top: "#0a1716", bottom: "#0a1f1c", text: "#eef7f4", muted: "#9bbdb6", brandText: "#7fd6b5" },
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
