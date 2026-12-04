/** Correction of a member's XP from the console. Pure: validation and the French answer for each outcome. */
import { z } from "zod";

/** Largest correction in one go (the XP ledger's own limit). */
export const MAX_CORRECTION = 10_000;

export const xpAdjustSchema = z
  .object({
    userId: z.uuid(),
    mode: z.enum(["add", "set"]),
    value: z.number().int().min(-MAX_CORRECTION).max(10_000_000),
    note: z.string().trim().max(200),
    requestId: z.uuid(),
  })
  .refine((v) => v.mode !== "set" || v.value >= 0, { message: "Un total ne peut pas être négatif." })
  .refine((v) => v.mode !== "add" || (v.value !== 0 && Math.abs(v.value) <= MAX_CORRECTION), {
    message: `Ajoute ou retire entre 1 et ${MAX_CORRECTION} XP à la fois.`,
  });

export type XpAdjustInput = z.infer<typeof xpAdjustSchema>;

export const XP_OUTCOMES = [
  "adjusted",
  "already",
  "unchanged",
  "negative",
  "too_large",
  "unknown_user",
] as const;
export type XpOutcome = (typeof XP_OUTCOMES)[number];

export function xpOutcomeMessage(outcome: XpOutcome, total: number): { ok: boolean; message: string } {
  const n = total.toLocaleString("fr-FR");
  switch (outcome) {
    case "adjusted":
      return { ok: true, message: `XP modifiée : total ${n} XP.` };
    case "already":
      return { ok: true, message: `Cette modification était déjà faite : total ${n} XP.` };
    case "unchanged":
      return { ok: true, message: `Rien à changer : total ${n} XP.` };
    case "negative":
      return { ok: false, message: `Impossible de descendre sous 0 (total actuel : ${n} XP).` };
    case "too_large":
      return {
        ok: false,
        message: `Pas plus de ${MAX_CORRECTION.toLocaleString("fr-FR")} XP d'écart à la fois (total actuel : ${n} XP).`,
      };
    case "unknown_user":
      return { ok: false, message: "Compte introuvable." };
  }
}
