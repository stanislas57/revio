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
  { bg: "#ede4ff", fg: "#4a17a8", bgDark: "#2a1f55", fgDark: "#cdb8ff" },
  { bg: "#ffe3f2", fg: "#9c0f62", bgDark: "#3d1630", fgDark: "#ffaedb" },
  { bg: "#e3eeff", fg: "#1d4ed8", bgDark: "#16264d", fgDark: "#a9c6ff" },
  { bg: "#efffc4", fg: "#3f5a00", bgDark: "#25330a", fgDark: "#d4f07a" },
];

export function tileHue(index: number): TileHue {
  return TILE_HUES[index % TILE_HUES.length]!;
}

export type GradeMood = {
  emoji: string;
  word: string;
  bg: string;
  fg: string;
  bgDark: string;
  fgDark: string;
};

/**
 * The colour and the emoji of one grade on the subject page (D-97), from its value out of 20. Decorative: the grade is
 * always written; the thresholds are a Revio convention, never a school's scale.
 */
export function gradeMood(outOf20: number): GradeMood {
  if (outOf20 >= 16)
    return {
      emoji: "🌟",
      word: "Excellent",
      bg: "#efffc4",
      fg: "#3f5a00",
      bgDark: "#25330a",
      fgDark: "#d4f07a",
    };
  if (outOf20 >= 12)
    return { emoji: "👍", word: "Bien", bg: "#e3eeff", fg: "#1d4ed8", bgDark: "#16264d", fgDark: "#a9c6ff" };
  if (outOf20 >= 10)
    return {
      emoji: "🙂",
      word: "La moyenne",
      bg: "#ede4ff",
      fg: "#4a17a8",
      bgDark: "#2a1f55",
      fgDark: "#cdb8ff",
    };
  return {
    emoji: "💪",
    word: "À retravailler",
    bg: "#ffe3f2",
    fg: "#9c0f62",
    bgDark: "#3d1630",
    fgDark: "#ffaedb",
  };
}
