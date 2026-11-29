/** Study group rules (pure). Revio conventions, enforced by migration 20261129150000_social_groups.sql. */

import { z } from "zod";
import { hasLink } from "./comments";

export const GROUP_NAME_MAX = 40;
export const GROUP_SIZE_MAX = 8;
export const GROUP_GOAL_MIN_HOURS = 1;
export const GROUP_GOAL_MAX_HOURS = 100;

export const createGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, { error: "Le nom doit faire au moins 3 caractères." })
    .max(GROUP_NAME_MAX, { error: `Le nom doit faire ${GROUP_NAME_MAX} caractères au plus.` })
    .refine((v) => !hasLink(v), { error: "Les liens ne sont pas autorisés dans un nom de groupe." }),
  goalHours: z
    .number({ error: "Indique un objectif en heures." })
    .int({ error: "Indique un nombre d'heures entier." })
    .min(GROUP_GOAL_MIN_HOURS, { error: `Au moins ${GROUP_GOAL_MIN_HOURS} heure.` })
    .max(GROUP_GOAL_MAX_HOURS, { error: `${GROUP_GOAL_MAX_HOURS} heures au plus.` }),
});

/**
 * Width in percent of each member's part of the weekly bar, in the given order. The parts never exceed the bar:
 * beyond the goal, each keeps its share of the total.
 */
export function progressSegments(minutes: readonly number[], goalMinutes: number): number[] {
  const total = minutes.reduce((a, b) => a + b, 0);
  const scale = Math.max(total, goalMinutes);
  return scale <= 0 ? minutes.map(() => 0) : minutes.map((m) => (m / scale) * 100);
}
