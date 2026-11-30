/**
 * Pure helpers of the « Ajouter un examen » picker (D-50): no typing, the person picks a kind, a subject and a day.
 * Dates are ISO days (YYYY-MM-DD), computed in UTC so they never depend on the machine's time zone.
 */

export const EXAM_KINDS = ["DS", "Contrôle", "Oral", "Partiel", "Bac blanc", "Examen"] as const;
export type ExamKind = (typeof EXAM_KINDS)[number];

const VOWEL = /^[aeiouyàâäéèêëîïôöùûüh]/i;

/** « DS de Maths », « Oral d'Anglais », « Partiel » alone when there is no subject. */
export function examTitle(kind: ExamKind, subjectName: string | null): string {
  if (!subjectName) return kind;
  return `${kind} ${VOWEL.test(subjectName) ? "d'" : "de "}${subjectName}`;
}

const DAY_MS = 86_400_000;
const utc = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
};
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function addDays(day: string, n: number): string {
  return iso(utc(day) + n * DAY_MS);
}

/** Monday = 0 … Sunday = 6. */
export function weekdayIndex(day: string): number {
  return (new Date(utc(day)).getUTCDay() + 6) % 7;
}

export type PickerDay = { iso: string; day: number; inDays: number; past: boolean; weekend: boolean };

/** `weeks` rows of seven days, Monday first, starting with the week of `today` (the days before it are `past`). */
export function calendarWeeks(today: string, weeks: number): PickerDay[][] {
  const start = addDays(today, -weekdayIndex(today));
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(start, w * 7 + d);
      const inDays = Math.round((utc(day) - utc(today)) / DAY_MS);
      return { iso: day, day: Number(day.slice(8)), inDays, past: inDays < 0, weekend: d >= 5 };
    }),
  );
}

/** The ready-made days: tomorrow, in 3 days, next week, in two weeks. */
export function quickDates(today: string): { label: string; iso: string }[] {
  return [
    { label: "Demain", iso: addDays(today, 1) },
    { label: "Dans 3 jours", iso: addDays(today, 3) },
    { label: "Dans 1 semaine", iso: addDays(today, 7) },
    { label: "Dans 2 semaines", iso: addDays(today, 14) },
  ];
}

/** « aujourd'hui », « demain », « dans 5 jours » (the countdown a card shows). */
export function inDaysLabel(n: number): string {
  return n === 0 ? "aujourd'hui" : n === 1 ? "demain" : `dans ${n} jours`;
}
