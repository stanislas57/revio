/** Study group rules (pure). Revio conventions, enforced by migration 20261129150000_social_groups.sql. */

import { z } from "zod";
import { hasLink } from "./comments";

export const GROUP_NAME_MAX = 40;
export const GROUP_SIZE_MAX = 8;
export const GROUP_GOAL_MIN_HOURS = 1;
export const GROUP_GOAL_MAX_HOURS = 100;

/**
 * The emojis a group can show, with the name a screen reader announces. A closed list (no free text, no photo):
 * the same as the check of migration 20261208100000_group_emoji.sql.
 */
export const GROUP_EMOJIS = [
  { emoji: "📚", label: "Livres" },
  { emoji: "🧪", label: "Éprouvette" },
  { emoji: "🧮", label: "Boulier" },
  { emoji: "🌍", label: "Planète" },
  { emoji: "🎨", label: "Palette" },
  { emoji: "🎵", label: "Note de musique" },
  { emoji: "⚽", label: "Ballon" },
  { emoji: "🚀", label: "Fusée" },
  { emoji: "💡", label: "Ampoule" },
  { emoji: "🔥", label: "Flamme" },
  { emoji: "🌱", label: "Pousse" },
  { emoji: "🦉", label: "Chouette" },
  { emoji: "🧠", label: "Cerveau" },
  { emoji: "📝", label: "Bloc-notes" },
  { emoji: "🏆", label: "Trophée" },
  { emoji: "⭐", label: "Étoile" },
] as const;

export type GroupEmoji = (typeof GROUP_EMOJIS)[number]["emoji"];

const EMOJI_VALUES = GROUP_EMOJIS.map((e) => e.emoji) as [GroupEmoji, ...GroupEmoji[]];

export const groupEmojiSchema = z.enum(EMOJI_VALUES, { error: "Choisis un emoji de la liste." }).nullable();

/** The emoji read from the database, or null when it is none of the list (never shown as is). */
export function toGroupEmoji(value: string | null | undefined): GroupEmoji | null {
  const parsed = groupEmojiSchema.safeParse(value ?? null);
  return parsed.success ? parsed.data : null;
}

export function groupEmojiLabel(emoji: GroupEmoji): string {
  return GROUP_EMOJIS.find((e) => e.emoji === emoji)?.label ?? "";
}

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
  emoji: groupEmojiSchema.default(null),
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
