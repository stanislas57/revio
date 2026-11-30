export const GRADE_KINDS = ["exam", "continuous", "practical", "oral", "project", "other"] as const;
export type GradeKind = (typeof GRADE_KINDS)[number];

export const GRADE_KIND_LABELS: Record<GradeKind, string> = {
  exam: "Examen",
  continuous: "Contrôle continu",
  practical: "TP",
  oral: "Oral",
  project: "Projet",
  other: "Autre",
};

export type Grade = {
  id: string;
  subjectId: string;
  label: string | null;
  value: number;
  maxValue: number;
  coefficient: number;
  gradedOn: string | null;
  kind: GradeKind;
};

export const SUBJECT_KINDS = ["specialty", "core", "option"] as const;
export type SubjectKind = (typeof SUBJECT_KINDS)[number];
export const SUBJECT_KIND_LABELS: Record<SubjectKind, string> = {
  specialty: "Spécialité",
  core: "Tronc commun",
  option: "Option",
};
/** The short tag written next to the name in the list (the design writes « Spé »). */
export const SUBJECT_KIND_TAGS: Record<SubjectKind, string> = {
  specialty: "Spé",
  core: "TC",
  option: "Option",
};

export type Subject = {
  id: string;
  name: string;
  coefficient: number;
  color: string | null;
  kind: SubjectKind | null;
  teachingUnit: string | null;
  semester: string | null;
  targetAverage: number | null;
  archived: boolean;
  isTemplate: boolean;
  grades: Grade[];
};

export type Exam = {
  id: string;
  subjectId: string | null;
  title: string;
  examOn: string;
  /** "HH:MM", both null when the hours are not known. */
  startTime: string | null;
  endTime: string | null;
  /** When it was added (ISO instant); « Prêt à X % » counts the revision from then. */
  createdAt: string;
};

export type AcademicSnapshot = {
  subjects: Subject[];
  exams: Exam[];
  targetAverage: number | null;
  today: string;
};
