/**
 * The look of a subject tile in the phone mockup (D-94): an emoji guessed from the name and one of four soft hues, by
 * place. Decorative only: the name and the figures are always written.
 */

const EMOJIS: readonly [RegExp, string][] = [
  [/math/i, "📐"],
  [/fran[cç]ais|litt[ée]rature|lettres/i, "📖"],
  [/philo/i, "💭"],
  [
    /anglais|espagnol|allemand|italien|chinois|portugais|arabe|russe|japonais|langue|lv\d|lca|latin|grec/i,
    "🌍",
  ],
  [/svt|biolog|sciences de la vie/i, "🧪"],
  [/physique|chimie/i, "⚗️"],
  [/histoire|g[ée]o|hggsp|emc|civique/i, "🏛️"],
  [/[ée]co|ses|gestion|droit/i, "📊"],
  [/info|nsi|num[ée]rique|snt|programm/i, "💻"],
  [/sport|eps/i, "🏃"],
  [/musique/i, "🎵"],
  [/art|dessin|plastique/i, "🎨"],
  [/techno|ing[ée]nieur|si\b/i, "⚙️"],
];

export function subjectEmoji(name: string): string {
  return EMOJIS.find(([re]) => re.test(name))?.[1] ?? "📚";
}

export type TileHue = { bg: string; fg: string; bgDark: string; fgDark: string };

/** Violet, pink, blue and lime, as in the mockup; the text colours reach 4.5:1 on their background. */
export const TILE_HUES: readonly TileHue[] = [
  // Forêt marine (D-126): mint, lagoon, sage, then lime, so neighbouring tiles stay apart.
  { bg: "#e3f2ed", fg: "#0b4c46", bgDark: "#0b3b35", fgDark: "#a9dcc9" },
  { bg: "#dff1f3", fg: "#0b4f63", bgDark: "#0b3440", fgDark: "#a9dfe8" },
  { bg: "#eef3e2", fg: "#3d5a1e", bgDark: "#25330f", fgDark: "#cfe3a9" },
  { bg: "#efffc4", fg: "#3f5a00", bgDark: "#25330a", fgDark: "#d4f07a" },
];

export function tileHue(index: number): TileHue {
  return TILE_HUES[index % TILE_HUES.length]!;
}

export type GradeMood = {
  bg: string;
  fg: string;
  bgDark: string;
  fgDark: string;
};

/**
 * The colour of one grade on the subject page (D-97), from its value out of 20. Decorative: the grade is
 * always written; the thresholds are a Revio convention, never a school's scale.
 */
export function gradeMood(outOf20: number): GradeMood {
  if (outOf20 >= 16)
    return {
      bg: "#efffc4",
      fg: "#3f5a00",
      bgDark: "#25330a",
      fgDark: "#d4f07a",
    };
  if (outOf20 >= 12) return { bg: "#e3f2ed", fg: "#0d6150", bgDark: "#0b3b35", fgDark: "#a9e3d0" };
  if (outOf20 >= 10)
    return {
      bg: "#eef7f4",
      fg: "#12503d",
      bgDark: "#173c36",
      fgDark: "#bfe3d7",
    };
  // Below 10: the soft coral that only « urgent » and the streak use (D-126).
  return {
    bg: "#ffe0d6",
    fg: "#9b3412",
    bgDark: "#3a1a10",
    fgDark: "#ffb59c",
  };
}
