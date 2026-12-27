/**
 * École Directe rules (pure, D-111). École Directe has no official API either: Revio reads the person's own grades
 * from the API its website uses. This file reads its answers; the sync itself follows the Pronote rules (D-110).
 * Field names come from the community documentation of that API, not from École Directe: unverified.
 */

import { z } from "zod";
import { PRONOTE_GRADE, type PronoteGradeInput } from "./pronote";

export const ED_API = "https://api.ecoledirecte.com/";

export const edCredentialsSchema = z.object({
  identifiant: z.string().trim().min(1, { error: "Écris ton identifiant." }).max(100),
  motdepasse: z.string().min(1, { error: "Écris ton mot de passe." }).max(200),
});
export type EdCredentials = z.infer<typeof edCredentialsSchema>;

/** The answer to the security question, kept so it is not asked again. */
export const edFaSchema = z.object({ cn: z.string().min(1).max(2000), cv: z.string().min(1).max(2000) });
export type EdFa = z.infer<typeof edFaSchema>;

/** École Directe's codes that Revio handles (the rest: « try later »). */
export const ED_OK = 200;
export const ED_SECURITY_QUESTION = 250;

export function edErrorMessage(code: number | null): string {
  if (code === 505) return "Identifiant ou mot de passe incorrect.";
  if (code === 516 || code === 517)
    return "École Directe a changé : la connexion n'est plus possible pour l'instant.";
  if (code === 520 || code === 525) return "La connexion à École Directe a expiré. Réessaie.";
  if (code === 535 || code === 74)
    return "École Directe limite les connexions pour le moment. Réessaie plus tard.";
  return "La synchronisation avec École Directe a échoué. Réessaie plus tard.";
}

const b64 = (s: string) => {
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
};

const questionSchema = z.object({
  question: z.string().min(1).max(4000),
  propositions: z.array(z.string().min(1).max(4000)).min(1).max(20),
});

/** The security question and its choices, decoded (École Directe sends them in base64). Null if unreadable. */
export function parseEdQuestion(
  data: unknown,
): { question: string; choices: { label: string; value: string }[] } | null {
  const parsed = questionSchema.safeParse(data);
  if (!parsed.success) return null;
  const question = b64(parsed.data.question);
  const choices = parsed.data.propositions.flatMap((value) => {
    const label = b64(value);
    return label ? [{ label: label.trim().slice(0, 200), value }] : [];
  });
  return question && choices.length > 0 ? { question: question.trim().slice(0, 300), choices } : null;
}

const noteSchema = z.object({
  id: z.union([z.number(), z.string()]),
  codeMatiere: z.string().optional().default(""),
  libelleMatiere: z.string().optional().default(""),
  valeur: z.string().optional().default(""),
  noteSur: z.string().optional().default(""),
  coef: z.string().optional().default("1"),
  date: z.string().optional().default(""),
  devoir: z.string().optional().default(""),
  nonSignificatif: z.boolean().optional().default(false),
  enLettre: z.boolean().optional().default(false),
});

/** « 12,5 » → 12.5; « Abs », « Disp », « NE », empty → null. */
export function edNumber(raw: string): number | null {
  const clean = raw.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  return Number(clean);
}

/**
 * The grades in École Directe's answer, in the shape the sync uses. A grade that does not count (marked « non
 * significatif », a letter, absent, exempted, not graded) is passed as « not a grade », so the sync skips it.
 */
export function parseEdGrades(data: unknown): PronoteGradeInput[] {
  const notes = z.object({ notes: z.array(z.unknown()) }).safeParse(data);
  if (!notes.success) return [];
  return notes.data.notes.flatMap((raw): PronoteGradeInput[] => {
    const n = noteSchema.safeParse(raw);
    if (!n.success) return [];
    const subjectId = (n.data.codeMatiere || n.data.libelleMatiere).trim();
    if (!subjectId) return [];
    const value = edNumber(n.data.valeur);
    const outOf = edNumber(n.data.noteSur);
    const coefficient = edNumber(n.data.coef);
    const counts = value !== null && !n.data.nonSignificatif && !n.data.enLettre;
    return [
      {
        id: String(n.data.id),
        subject: { id: subjectId, name: (n.data.libelleMatiere || subjectId).trim() },
        value: { kind: counts ? PRONOTE_GRADE : 1, points: value ?? -1 },
        outOf: { kind: outOf !== null ? PRONOTE_GRADE : 1, points: outOf ?? -1 },
        coefficient: coefficient ?? 1,
        date: n.data.date.slice(0, 10),
        comment: n.data.devoir,
      },
    ];
  });
}
