import { z } from "zod";

export const SCHOOL_KINDS = ["lycee", "lycee_pro", "universite", "ecole"] as const;
export type SchoolKind = (typeof SCHOOL_KINDS)[number];

export const SCHOOL_KIND_LABELS: Record<SchoolKind, string> = {
  lycee: "Lycée général et technologique",
  lycee_pro: "Lycée professionnel",
  universite: "Université, IUT ou faculté",
  ecole: "École, CFA ou autre établissement",
};

export type School = {
  id: string;
  name: string;
  kind: SchoolKind;
  isPublic: boolean | null;
  city: string | null;
  postalCode: string | null;
  department: string | null;
};

/**
 * Lowercase, no accents, words separated by one space. The database stores the same form of every school
 * (scripts/build-schools*-migration.mjs), so a search matches whatever the accents or capitals typed.
 */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export const MIN_QUERY_LENGTH = 2;

export const schoolSearchSchema = z.object({
  query: z
    .string()
    .max(80, { error: "Recherche trop longue." })
    .transform(normalizeSearch)
    .refine((q) => q.length >= MIN_QUERY_LENGTH, { error: `Tape au moins ${MIN_QUERY_LENGTH} lettres.` }),
  kind: z.enum(SCHOOL_KINDS).nullable().default(null),
});
export type SchoolSearchInput = z.input<typeof schoolSearchSchema>;

export const CUSTOM_SCHOOL_MIN_LENGTH = 2;
export const CUSTOM_SCHOOL_MAX_LENGTH = 120;

/** Trimmed, single spaces: the form in which a typed school name is checked and saved. */
export function cleanSchoolName(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** A school typed by hand because it is not in the list; `null` = none. */
export const customSchoolNameSchema = z
  .string()
  .transform(cleanSchoolName)
  .pipe(
    z
      .string()
      .min(CUSTOM_SCHOOL_MIN_LENGTH, { error: "Nom d'école trop court." })
      .max(CUSTOM_SCHOOL_MAX_LENGTH, { error: "Nom d'école trop long." }),
  )
  .nullable()
  .default(null);

/** UAI codes (or `ONI…` ids) are letters and digits, 3 to 20 characters. */
export const schoolIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9]{3,20}$/, { error: "École inconnue." })
  .nullable();

/** A listed school and a typed one exclude each other (same rule as the database). */
export const oneSchoolOnly = (v: { schoolId: string | null; customSchoolName: string | null }) =>
  v.schoolId === null || v.customSchoolName === null;
export const ONE_SCHOOL_ERROR = "Choisis une école de la liste ou saisis son nom, pas les deux.";

/** The school choice. `schoolId: null` without a typed name removes it. */
export const mySchoolSchema = z
  .object({ schoolId: schoolIdSchema, customSchoolName: customSchoolNameSchema })
  .refine(oneSchoolOnly, { error: ONE_SCHOOL_ERROR });
export type MySchoolInput = z.input<typeof mySchoolSchema>;

export function describeSchool(s: Pick<School, "city" | "department" | "isPublic">): string {
  const place = [s.city, s.department].filter(Boolean).join(", ");
  const status = s.isPublic === null ? "" : s.isPublic ? "public" : "privé";
  return [place, status].filter(Boolean).join(" · ");
}
