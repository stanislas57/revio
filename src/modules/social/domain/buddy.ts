/** Study buddy rules (pure). Revio conventions, enforced by migration 20261129160000_social_buddies.sql. */

import { z } from "zod";
import { hasLink } from "./comments";

export const MEET_LABEL_MAX = 40;

/** The four cheers a buddy can send (D-95): a gesture, never a text. Same list as the database check. */
export const CHEERS = ["💪", "🔥", "👏", "🌱"] as const;
export type Cheer = (typeof CHEERS)[number];
export const cheerSchema = z.enum(CHEERS);

/** The challenge of the day for two, in minutes (Revio convention). */
export const DUO_GOAL_MINUTES = 25;
export const MEET_MAX_DAYS = 30;

export const meetingSchema = z.object({
  /** ISO instant, built by the browser from the chosen local date and time. */
  at: z.iso.datetime({ offset: true, error: "Choisis une date et une heure." }),
  label: z
    .string()
    .trim()
    .max(MEET_LABEL_MAX, { error: `${MEET_LABEL_MAX} caractères au plus.` })
    .refine((v) => !hasLink(v), { error: "Les liens ne sont pas autorisés." }),
});

/** « aujourd'hui à 17:30 », « demain à 09:00 », « le 3 décembre à 17:30 », in the given time zone. */
export function formatMeeting(iso: string, timeZone: string, now: Date = new Date()): string {
  const at = new Date(iso);
  const day = (d: Date) => new Intl.DateTimeFormat("fr-CA", { timeZone, dateStyle: "short" }).format(d);
  const time = new Intl.DateTimeFormat("fr-FR", { timeZone, hour: "2-digit", minute: "2-digit" }).format(at);
  if (day(at) === day(now)) return `aujourd'hui à ${time}`;
  if (day(at) === day(new Date(now.getTime() + 86_400_000))) return `demain à ${time}`;
  const date = new Intl.DateTimeFormat("fr-FR", { timeZone, day: "numeric", month: "long" }).format(at);
  return `le ${date} à ${time}`;
}

/** A meeting stays on the card for one hour after its time. */
export function isMeetingCurrent(iso: string, now: Date = new Date()): boolean {
  return new Date(iso).getTime() > now.getTime() - 3_600_000;
}

/** The phone notification of a buddy invitation (D-146): a first name or @username, nothing else. */
export function buddyInviteMessage(name: string): { title: string; body: string } {
  const who = name.trim().slice(0, 60) || "Un ami";
  return {
    title: "Invitation en binôme",
    body: `${who} t'invite à être son binôme sur Revio. Touche pour répondre.`,
  };
}
