/**
 * Prototype only (/design-system/refonte): the proposed "white drifting to a very pale blue" theme, light and
 * dark, and a WCAG contrast measure so the page shows measured values instead of claimed ones.
 */

export type ThemeName = "light" | "dark";

export type RefonteTheme = {
  /** Page background: white at the top, a barely perceptible blue at the bottom. */
  bgTop: string;
  bgBottom: string;
  surface: string;
  surfaceTint: string;
  line: string;
  text: string;
  muted: string;
  /** Violet used as TEXT (links, figures). */
  violetText: string;
  /** Violet used as a FILL under white text (buttons). */
  violetFill: string;
  magentaText: string;
  lime: string;
  ink: string;
  deep: string;
};

export const THEMES: Record<ThemeName, RefonteTheme> = {
  light: {
    bgTop: "#ffffff",
    bgBottom: "#eef5ff",
    surface: "#ffffff",
    surfaceTint: "#f3f8ff",
    line: "#dde6f6",
    text: "#1a1030",
    muted: "#574e6b",
    violetText: "#5b1bc4",
    violetFill: "#7b2ff7",
    magentaText: "#c0157a",
    lime: "#c6f432",
    ink: "#1a1030",
    deep: "#332a8f",
  },
  dark: {
    bgTop: "#110c22",
    bgBottom: "#0c1430",
    surface: "#1b1636",
    surfaceTint: "#1f2142",
    line: "#352f5e",
    text: "#f4f1ff",
    muted: "#c3bbdc",
    violetText: "#b8acff",
    violetFill: "#7b2ff7",
    magentaText: "#ff8fd0",
    lime: "#c6f432",
    ink: "#1a1030",
    deep: "#4a3dbb",
  },
};

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`Not a #rrggbb colour: ${hex}`);
  const n = Number.parseInt(m[1], 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** WCAG 2.x contrast ratio, rounded down to 2 decimals (never rounded up into a pass). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.floor(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

export type ContrastPair = { label: string; fg: string; bg: string; ratio: number; min: number };

/** The pairs the prototype actually uses. min = 4.5 for body text, 3 for large text and icons. */
export function contrastPairs(t: RefonteTheme): ContrastPair[] {
  const pairs: Omit<ContrastPair, "ratio">[] = [
    { label: "Texte sur le bas du fond", fg: t.text, bg: t.bgBottom, min: 4.5 },
    { label: "Texte secondaire sur le bas du fond", fg: t.muted, bg: t.bgBottom, min: 4.5 },
    { label: "Texte secondaire sur une carte", fg: t.muted, bg: t.surface, min: 4.5 },
    { label: "Texte secondaire sur une carte teintée", fg: t.muted, bg: t.surfaceTint, min: 4.5 },
    { label: "Violet (texte) sur une carte", fg: t.violetText, bg: t.surface, min: 4.5 },
    { label: "Violet (texte) sur le bas du fond", fg: t.violetText, bg: t.bgBottom, min: 4.5 },
    { label: "Magenta (texte) sur une carte", fg: t.magentaText, bg: t.surface, min: 4.5 },
    { label: "Blanc sur bouton violet", fg: "#ffffff", bg: t.violetFill, min: 4.5 },
    { label: "Blanc sur Violet profond", fg: "#ffffff", bg: t.deep, min: 4.5 },
    { label: "Encre sur citron", fg: t.ink, bg: t.lime, min: 4.5 },
    { label: "Blanc sur la fin du dégradé (magenta)", fg: "#ffffff", bg: "#c0157a", min: 4.5 },
  ];
  return pairs.map((p) => ({ ...p, ratio: contrast(p.fg, p.bg) }));
}
