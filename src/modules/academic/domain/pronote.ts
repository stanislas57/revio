/**
 * Pronote synchronisation rules (pure, D-110). The server reads the person's own grades with the unofficial pawnote
 * library; this file decides what that means in Revio: which subjects to link or create, which grades to add, update
 * or remove. Revio conventions, never presented as Pronote's or the school's.
 */

import { z } from "zod";
import { findSubject, subjectKey } from "./subject-catalog";

/** Pronote servers are hosted by Index Education: anything else is refused (the server never calls an unknown host). */
const PRONOTE_HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.index-education\.net$/;

export function isPronoteUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return (
      url.protocol === "https:" &&
      PRONOTE_HOST.test(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port
    );
  } catch {
    return false;
  }
}

/** The content of the QR code Pronote shows for its mobile app (« jeton », « login », « url »). */
export const pronoteQrSchema = z.object({
  jeton: z.string().min(1).max(4000),
  login: z.string().min(1).max(4000),
  url: z.string().max(300).refine(isPronoteUrl, { error: "Ce QR code ne vient pas d'un serveur Pronote." }),
});
export type PronoteQr = z.infer<typeof pronoteQrSchema>;

/** Reads the text of a scanned QR code. Null when it is not a Pronote QR code. */
export function parsePronoteQr(text: string): PronoteQr | null {
  try {
    const parsed = pronoteQrSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** The 4-digit code chosen in Pronote when the QR code was made. */
export const pronotePinSchema = z.string().regex(/^\d{4}$/, { error: "Le code fait 4 chiffres." });

/** Pronote's grade kinds (pawnote `GradeKind`): only a real grade and the « counted as 0 » ones are kept. */
export const PRONOTE_GRADE = 0;
const PRONOTE_ZERO_KINDS = new Set([6, 7]); // absent (0), not returned (0)

export type PronoteGradeInput = {
  id: string;
  subject: { id: string; name: string };
  value: { kind: number; points: number };
  outOf: { kind: number; points: number };
  coefficient: number;
  /** YYYY-MM-DD, in Paris. */
  date: string;
  comment: string;
};

export type ExistingSubject = { id: string; name: string; externalId: string | null; archived: boolean };
export type ExistingGrade = { id: string; externalId: string };

export type SyncPlan = {
  /** Existing Revio subjects with the same name: they get the Pronote id (no duplicate). */
  link: { subjectId: string; externalId: string }[];
  create: { externalId: string; name: string }[];
  /** Keyed by the Pronote id of the grade and of its subject. */
  upsert: {
    externalId: string;
    subjectExternalId: string;
    value: number;
    maxValue: number;
    coefficient: number;
    gradedOn: string;
    label: string | null;
  }[];
  /** Grades synchronised earlier that Pronote no longer lists. */
  remove: string[];
  /** Grades Pronote lists without a value Revio can count (absent, exempted, not graded…). */
  skipped: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** « MATHEMATIQUES » → « Mathématiques » when the repertoire knows it, else « Mathematiques ». */
export function pronoteSubjectName(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, " ").slice(0, 80);
  const known = findSubject(clean);
  if (known) return known.name.slice(0, 80);
  const lower = clean.toLocaleLowerCase("fr-FR");
  return clean === clean.toLocaleUpperCase("fr-FR")
    ? lower.charAt(0).toLocaleUpperCase("fr-FR") + lower.slice(1)
    : clean;
}

/** The school service a synchronised row comes from: the first part of its external id. */
export type SchoolSource = "pronote" | "ecoledirecte";

/**
 * What a sync changes. `complete` is false when part of Pronote could not be read: then nothing is removed.
 */
export function planPronoteSync(input: {
  subjects: readonly ExistingSubject[];
  grades: readonly ExistingGrade[];
  pronote: readonly PronoteGradeInput[];
  complete: boolean;
  /** Pronote by default; École Directe uses the same rules (D-111). */
  source?: SchoolSource;
}): SyncPlan {
  const source = input.source ?? "pronote";
  const externalSubject = (id: string) => `${source}:subject:${id}`.slice(0, 200);
  const externalGrade = (id: string) => `${source}:grade:${id}`.slice(0, 200);
  const plan: SyncPlan = { link: [], create: [], upsert: [], remove: [], skipped: 0 };
  const linked = new Set(input.subjects.flatMap((s) => (s.externalId ? [s.externalId] : [])));
  const byKey = new Map<string, ExistingSubject>();
  for (const s of input.subjects) {
    if (!s.externalId && !s.archived && !byKey.has(subjectKey(s.name))) byKey.set(subjectKey(s.name), s);
  }
  const seenGrades = new Set<string>();
  const planned = new Set<string>();

  for (const g of input.pronote) {
    const zero = PRONOTE_ZERO_KINDS.has(g.value.kind);
    const maxValue = round2(g.outOf.points);
    const value = zero ? 0 : round2(g.value.points);
    const counted =
      (g.value.kind === PRONOTE_GRADE || zero) &&
      g.outOf.kind === PRONOTE_GRADE &&
      Number.isFinite(value) &&
      maxValue > 0 &&
      maxValue <= 9999 &&
      value >= 0 &&
      value <= maxValue &&
      Number.isFinite(g.coefficient) &&
      g.coefficient >= 0 &&
      g.coefficient <= 100 &&
      /^\d{4}-\d{2}-\d{2}$/.test(g.date);
    if (!counted) {
      plan.skipped++;
      continue;
    }
    const subjectExternalId = externalSubject(g.subject.id);
    if (!linked.has(subjectExternalId) && !planned.has(subjectExternalId)) {
      planned.add(subjectExternalId);
      const name = pronoteSubjectName(g.subject.name);
      const same = byKey.get(subjectKey(name)) ?? byKey.get(subjectKey(g.subject.name));
      if (same) {
        byKey.delete(subjectKey(same.name));
        plan.link.push({ subjectId: same.id, externalId: subjectExternalId });
      } else plan.create.push({ externalId: subjectExternalId, name });
    }
    const externalId = externalGrade(g.id);
    if (seenGrades.has(externalId)) continue;
    seenGrades.add(externalId);
    const label = g.comment.trim().replace(/\s+/g, " ").slice(0, 120);
    plan.upsert.push({
      externalId,
      subjectExternalId,
      value,
      maxValue,
      coefficient: round2(g.coefficient),
      gradedOn: g.date,
      label: zero ? `${label ? `${label} · ` : ""}compté 0`.slice(0, 120) : label || null,
    });
  }

  if (input.complete) {
    plan.remove = input.grades.filter((g) => !seenGrades.has(g.externalId)).map((g) => g.id);
  }
  return plan;
}

/** How long a sync stays fresh before the Notes page asks for a new one. */
export const PRONOTE_REFRESH_MINUTES = 120;

export function isSyncStale(lastSyncedAt: string | null, now = Date.now()): boolean {
  if (!lastSyncedAt) return true;
  return now - Date.parse(lastSyncedAt) > PRONOTE_REFRESH_MINUTES * 60_000;
}
