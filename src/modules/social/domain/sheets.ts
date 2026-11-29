/**
 * Shared sheet rules (pure). Revio conventions, enforced by migration 20261129170000_social_sheets.sql: keep both
 * in sync.
 */

import { z } from "zod";
import { hasLink } from "./comments";

export const SHEET_MAX_CARDS = 50;
export const SHEET_XP = 40;
export const SHEET_XP_MIN_CARDS = 5;
export const SHEET_XP_DAILY_CAP = 3;
export const SECONDS_PER_CARD_MIN = 3;

const noLink = { error: "Les liens ne sont pas autorisés dans une fiche." };
const text = (max: number, empty: string) =>
  z
    .string()
    .trim()
    .min(1, { error: empty })
    .max(max, { error: `${max} caractères au plus.` })
    .refine((v) => !hasLink(v), noLink);

export const createSheetSchema = z.object({
  title: text(80, "Donne un titre à ta fiche.").refine((v) => v.length >= 3, {
    error: "Le titre doit faire au moins 3 caractères.",
  }),
  subjectLabel: z
    .string()
    .trim()
    .max(40, { error: "40 caractères au plus pour la matière." })
    .refine((v) => !hasLink(v), noLink),
  cards: z
    .array(
      z.object({
        front: text(300, "Chaque carte a besoin d'une question."),
        back: text(600, "Chaque carte a besoin d'une réponse."),
      }),
    )
    .min(1, { error: "Ajoute au moins une carte." })
    .max(SHEET_MAX_CARDS, { error: `${SHEET_MAX_CARDS} cartes au plus.` }),
});

export type CreateSheetInput = z.input<typeof createSheetSchema>;

/** « environ 9 min »: about 30 seconds a card (a display estimate only). */
export function estimatedMinutes(cardCount: number): number {
  return Math.max(1, Math.round(cardCount / 2));
}

export function sheetSummary(s: { subjectLabel: string | null; cardCount: number; reviews: number }): string {
  return [
    s.subjectLabel,
    `${s.cardCount} carte${s.cardCount > 1 ? "s" : ""}`,
    `environ ${estimatedMinutes(s.cardCount)} min`,
    s.reviews > 0 ? `révisée par ${s.reviews} ami${s.reviews > 1 ? "s" : ""}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export type ReviewOutcome = "rewarded" | "own" | "short_sheet" | "already" | "daily_cap";

export function reviewMessage(outcome: ReviewOutcome): string {
  switch (outcome) {
    case "rewarded":
      return `Fiche révisée : +${SHEET_XP} XP.`;
    case "own":
      return "Fiche révisée. Pas d'XP sur tes propres fiches.";
    case "short_sheet":
      return `Fiche révisée. Les fiches de moins de ${SHEET_XP_MIN_CARDS} cartes ne rapportent pas d'XP.`;
    case "already":
      return "Fiche révisée. Tu avais déjà gagné l'XP de cette fiche.";
    case "daily_cap":
      return `Fiche révisée. Tu as atteint les ${SHEET_XP_DAILY_CAP} fiches récompensées du jour.`;
  }
}
