/**
 * Comment rules (pure). Revio conventions, mirrored by the database (migration
 * 20261129130000_social_reactions_comments.sql): keep both in sync.
 */

import { z } from "zod";

export const COMMENT_MAX_LENGTH = 280;

/** Comments carry no link: users may be minors. */
const LINK = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|fr|net|org|io|gg|be|ch|me|ly|app|co)(\/|(?![a-z0-9_])))/i;

export function hasLink(text: string): boolean {
  return LINK.test(text);
}

export const commentBodySchema = z
  .string()
  .trim()
  .min(1, { error: "Écris un commentaire." })
  .max(COMMENT_MAX_LENGTH, { error: `${COMMENT_MAX_LENGTH} caractères maximum.` })
  .refine((v) => !hasLink(v), { error: "Les liens ne sont pas autorisés dans les commentaires." });

export const REPORT_REASONS = [
  { value: "insult", label: "Insulte" },
  { value: "harassment", label: "Harcèlement" },
  { value: "personal_info", label: "Informations personnelles" },
  { value: "other", label: "Autre problème" },
] as const;
