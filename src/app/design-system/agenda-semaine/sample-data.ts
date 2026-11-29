/** Invented week for the prototype (23 → 29 November): nothing here comes from the database. */
export type SampleKind = "class" | "study" | "exam";

export type SampleEvent = {
  id: string;
  /** 0 = Monday … 6 = Sunday. */
  day: number;
  title: string;
  kind: SampleKind;
  start: string;
  end: string;
  place?: string;
  tint: number;
};

export const DAYS = [
  { label: "lun.", long: "lundi", date: 23 },
  { label: "mar.", long: "mardi", date: 24 },
  { label: "mer.", long: "mercredi", date: 25 },
  { label: "jeu.", long: "jeudi", date: 26 },
  { label: "ven.", long: "vendredi", date: 27 },
  { label: "sam.", long: "samedi", date: 28 },
  { label: "dim.", long: "dimanche", date: 29 },
] as const;

export const TODAY_INDEX = 2;
export const FIRST_HOUR = 8;
export const LAST_HOUR = 18;

/** Includes the three cases to look at: a 25-minute course (Tue), three courses at once (Wed), a very long name (Fri). */
export const SAMPLE_EVENTS: SampleEvent[] = [
  {
    id: "1",
    day: 0,
    title: "Maths",
    kind: "class",
    start: "08:00",
    end: "10:00",
    place: "Salle 204",
    tint: 1,
  },
  {
    id: "2",
    day: 0,
    title: "Philosophie",
    kind: "class",
    start: "10:15",
    end: "12:15",
    place: "Salle 112",
    tint: 0,
  },
  {
    id: "3",
    day: 0,
    title: "Anglais",
    kind: "class",
    start: "14:00",
    end: "15:30",
    place: "Salle 305",
    tint: 1,
  },
  { id: "4", day: 0, title: "Maths", kind: "study", start: "16:30", end: "17:30", tint: 0 },
  {
    id: "5",
    day: 1,
    title: "Histoire-Géographie",
    kind: "class",
    start: "08:00",
    end: "09:30",
    place: "Salle 118",
    tint: 0,
  },
  { id: "6", day: 1, title: "SVT", kind: "class", start: "08:30", end: "10:30", place: "Labo 2", tint: 1 },
  { id: "7", day: 1, title: "Point devoirs", kind: "class", start: "11:00", end: "11:25", tint: 0 },
  {
    id: "8",
    day: 1,
    title: "Enseignement scientifique",
    kind: "class",
    start: "14:00",
    end: "16:00",
    place: "Salle 210",
    tint: 1,
  },
  {
    id: "9",
    day: 2,
    title: "Mathématiques",
    kind: "class",
    start: "09:00",
    end: "11:00",
    place: "Salle 204",
    tint: 1,
  },
  {
    id: "10",
    day: 2,
    title: "Physique-Chimie",
    kind: "class",
    start: "09:30",
    end: "11:00",
    place: "Labo 1",
    tint: 0,
  },
  {
    id: "11",
    day: 2,
    title: "Anglais LVA",
    kind: "class",
    start: "10:00",
    end: "11:30",
    place: "Salle 305",
    tint: 1,
  },
  { id: "12", day: 2, title: "Philosophie", kind: "study", start: "14:00", end: "15:00", tint: 0 },
  {
    id: "13",
    day: 3,
    title: "Maths",
    kind: "class",
    start: "08:00",
    end: "10:00",
    place: "Salle 204",
    tint: 1,
  },
  {
    id: "14",
    day: 3,
    title: "Philosophie",
    kind: "class",
    start: "10:15",
    end: "12:15",
    place: "Salle 112",
    tint: 0,
  },
  {
    id: "15",
    day: 3,
    title: "DS de Maths",
    kind: "exam",
    start: "14:00",
    end: "16:00",
    place: "Amphi",
    tint: 0,
  },
  { id: "16", day: 4, title: "SVT", kind: "class", start: "08:00", end: "10:00", place: "Labo 2", tint: 1 },
  {
    id: "17",
    day: 4,
    title: "Anglais",
    kind: "class",
    start: "10:30",
    end: "11:30",
    place: "Salle 305",
    tint: 0,
  },
  {
    id: "18",
    day: 4,
    title: "Éducation physique et sportive",
    kind: "class",
    start: "15:00",
    end: "17:00",
    place: "Gymnase",
    tint: 1,
  },
  { id: "19", day: 5, title: "SES", kind: "study", start: "10:00", end: "11:30", tint: 0 },
  { id: "20", day: 6, title: "Maths", kind: "study", start: "16:00", end: "17:00", tint: 0 },
];
