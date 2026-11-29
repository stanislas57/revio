import { z } from "zod";
import { customSchoolNameSchema, ONE_SCHOOL_ERROR, oneSchoolOnly, schoolIdSchema } from "./schools";

/** Years of study offered in the onboarding (France: lycée, then higher education). */
export const STUDY_LEVELS = [
  "seconde",
  "premiere",
  "terminale",
  "bac1",
  "bac2",
  "bac3",
  "master",
  "other",
] as const;
export type StudyLevel = (typeof STUDY_LEVELS)[number];

export const STUDY_LEVEL_LABELS: Record<StudyLevel, { label: string; hint: string }> = {
  seconde: { label: "Seconde", hint: "Lycée" },
  premiere: { label: "Première", hint: "Lycée" },
  terminale: { label: "Terminale", hint: "Lycée, bac" },
  bac1: { label: "Bac + 1", hint: "L1, BUT 1, BTS 1, prépa 1" },
  bac2: { label: "Bac + 2", hint: "L2, BUT 2, BTS 2, prépa 2" },
  bac3: { label: "Bac + 3", hint: "Licence, BUT 3, bachelor" },
  master: { label: "Bac + 4 ou 5", hint: "Master, école" },
  other: { label: "Autre", hint: "Collège, reprise d'études…" },
};

/**
 * Optional. `prefer_not` records "Je ne veux pas répondre"; not answering at all is `null`. The database still
 * accepts the removed value `non_binary`: an answer saved with it is read as `null`.
 */
export const GENDERS = ["female", "male", "prefer_not"] as const;
export type Gender = (typeof GENDERS)[number];

export const GENDER_LABELS: Record<Gender, string> = {
  female: "Fille ou femme",
  male: "Garçon ou homme",
  prefer_not: "Je ne veux pas répondre",
};

const answersShape = z.object({
  schoolId: schoolIdSchema,
  customSchoolName: customSchoolNameSchema,
  studyLevel: z.enum(STUDY_LEVELS, { error: "Niveau d'études inconnu." }).nullable(),
  gender: z.enum(GENDERS, { error: "Réponse inconnue." }).nullable(),
});

/** Answers of the onboarding. Every field may be left empty. */
export const educationAnswersSchema = answersShape.refine(oneSchoolOnly, { error: ONE_SCHOOL_ERROR });
export type EducationAnswers = z.input<typeof educationAnswersSchema>;

/** "Mes informations": study level and gender only (the school has its own picker and button). */
export const educationDetailsSchema = answersShape.pick({ studyLevel: true, gender: true });
export type EducationDetails = z.infer<typeof educationDetailsSchema>;
