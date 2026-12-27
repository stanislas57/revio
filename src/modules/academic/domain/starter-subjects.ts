/** The subjects offered at the first visit (D-90): common high-school ones, editable afterwards. Not a curriculum. */
export const STARTER_SUBJECTS = [
  "Mathématiques",
  "Français",
  "Anglais",
  "Histoire-Géographie",
  "Physique-Chimie",
  "SVT",
  "Philosophie",
  "SES",
  "Espagnol",
  "Allemand",
  "EPS",
  "NSI",
] as const;
export type StarterSubject = (typeof STARTER_SUBJECTS)[number];

/** The goals offered at the first visit, on /20. */
export const STARTER_GOALS = [10, 12, 14, 16] as const;
