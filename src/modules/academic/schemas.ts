import { z } from "zod";
import { GRADE_KINDS, SUBJECT_KINDS } from "./domain/types";
import { isIsoDate } from "./domain/dates";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `${max} caractères maximum.` })
    .nullish()
    .transform((v) => (v ? v : null));

const isoDate = z.string().refine(isIsoDate, { error: "Date invalide." });

const average = z
  .number({ error: "Nombre attendu." })
  .min(0, { error: "Entre 0 et 20." })
  .max(20, { error: "Entre 0 et 20." });

export const subjectSchema = z.object({
  name: z.string().trim().min(1, { error: "Nom obligatoire." }).max(80, { error: "80 caractères maximum." }),
  coefficient: z
    .number({ error: "Coefficient invalide." })
    .min(0, { error: "Coefficient entre 0 et 100." })
    .max(100, { error: "Coefficient entre 0 et 100." }),
  teachingUnit: optionalText(80),
  semester: optionalText(40),
  targetAverage: average.nullish().transform((v) => v ?? null),
  // Left out (undefined) = unchanged when editing; null = cleared.
  kind: z.enum(SUBJECT_KINDS).nullish(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, { error: "Couleur invalide." })
    .nullish(),
});
export type SubjectInput = z.input<typeof subjectSchema>;

export const gradeSchema = z
  .object({
    subjectId: z.uuid({ error: "Matière invalide." }),
    label: optionalText(120),
    value: z.number({ error: "Note invalide." }).min(0, { error: "La note ne peut pas être négative." }),
    maxValue: z.number({ error: "Barème invalide." }).positive({ error: "Barème > 0." }).max(1000),
    coefficient: z
      .number({ error: "Coefficient invalide." })
      .min(0, { error: "Coefficient entre 0 et 100." })
      .max(100, { error: "Coefficient entre 0 et 100." }),
    gradedOn: isoDate.nullish().transform((v) => v ?? null),
    kind: z.enum(GRADE_KINDS),
  })
  .refine((g) => g.value <= g.maxValue, { error: "La note dépasse le barème.", path: ["value"] });
export type GradeFormInput = z.input<typeof gradeSchema>;

const optionalTime = z
  .union([z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: "Heure invalide (HH:MM)." }), z.literal("")])
  .nullish()
  .transform((v) => (v ? v : null));

const examFields = z.object({
  subjectId: z
    .uuid()
    .nullish()
    .transform((v) => v ?? null),
  title: z
    .string()
    .trim()
    .min(1, { error: "Titre obligatoire." })
    .max(120, { error: "120 caractères maximum." }),
  examOn: isoDate,
  /** Optional hours: both or none. */
  startTime: optionalTime,
  endTime: optionalTime,
});
export const examSchema = examFields.superRefine((e, ctx) => {
  if ((e.startTime === null) !== (e.endTime === null)) {
    ctx.addIssue({
      code: "custom",
      path: [e.startTime === null ? "startTime" : "endTime"],
      message: "Renseigne l'heure de début et de fin, ou aucune.",
    });
  } else if (e.startTime !== null && e.endTime !== null && e.endTime <= e.startTime) {
    ctx.addIssue({ code: "custom", path: ["endTime"], message: "La fin doit être après le début." });
  }
});
export type ExamInput = z.input<typeof examSchema>;

export const targetSchema = average.nullable();
export const idSchema = z.uuid({ error: "Identifiant invalide." });

export const hypothesisSchema = z.object({
  subjectId: z.uuid({ error: "Matière invalide." }),
  value: z.number({ error: "Nombre attendu." }).min(0, { error: "Note ≥ 0." }),
  maxValue: z.number({ error: "Nombre attendu." }).positive({ error: "Barème > 0." }).max(1000),
  coefficient: z.number({ error: "Nombre attendu." }).min(0, { error: "Coefficient ≥ 0." }).max(1000),
});

export const scenarioSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Donne un nom au scénario." })
    .max(60, { error: "60 caractères maximum." }),
  hypotheses: z
    .array(hypothesisSchema)
    .min(1, { error: "Ajoute au moins une note hypothétique." })
    .max(20, { error: "20 notes hypothétiques au maximum." }),
});
export type ScenarioInput = z.input<typeof scenarioSchema>;

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: "Heure invalide." });

/** The revision blocks of « Répartir mon temps » that the person places in the agenda. */
export const planBlocksSchema = z
  .array(
    z
      .object({
        subjectId: z.uuid({ error: "Matière invalide." }),
        date: isoDate,
        startTime: hhmm,
        endTime: hhmm,
      })
      .refine((b) => b.startTime < b.endTime, { error: "Un créneau finit après son début." }),
  )
  .min(1, { error: "Rien à placer." })
  .max(40, { error: "40 créneaux au maximum." });
export type PlanBlocksInput = z.input<typeof planBlocksSchema>;
