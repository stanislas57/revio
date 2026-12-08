/**
 * Group discussion rules (pure). Revio conventions, mirrored by the database (migration
 * 20261208110000_group_messages.sql): keep both in sync.
 */

import { z } from "zod";
import { hasLink } from "./comments";

export const GROUP_MESSAGE_MAX_LENGTH = 280;
/** The discussion shows the last messages only. */
export const GROUP_MESSAGES_SHOWN = 50;

export const groupMessageBodySchema = z
  .string()
  .trim()
  .min(1, { error: "Écris un message." })
  .max(GROUP_MESSAGE_MAX_LENGTH, { error: `${GROUP_MESSAGE_MAX_LENGTH} caractères maximum.` })
  .refine((v) => !hasLink(v), { error: "Les liens ne sont pas autorisés dans la discussion." });

const rtf = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });

/** « à l'instant », « il y a 5 minutes », « hier »: an age, computed on the server when the page is built. */
export function ago(iso: string, now: number): string {
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return rtf.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours < 24) return rtf.format(-hours, "hour");
  return rtf.format(-Math.round(hours / 24), "day");
}
