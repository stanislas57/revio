/**
 * Revio advice for the next three days (D-84): for today, tomorrow and the day after, one or two subjects, a suggested
 * duration and why. Deterministic and explainable, no AI. A Revio convention, not an official method:
 *
 *  - every day shares the daily goal of the person (Réglages, 30 min by default; 15 min at least);
 *  - a subject is worth its priority score (academic `computePriorities`: points of overall average missing, boosted by
 *    a close exam); an exam within 7 days multiplies it by up to 4, the closer the more;
 *  - a subject whose exam is over is no longer advised; a subject with nothing missing is advised only before an exam;
 *  - to vary, a subject advised the day before counts less (×0.4), unless its exam is within 2 days;
 *  - at most two subjects a day (one when the goal is under 30 min), each at least 15 min, durations in steps of 5.
 */

export const ADVICE_DAYS = 3;
export const EXAM_WINDOW_DAYS = 7;
export const MIN_ITEM_MINUTES = 15;
const REPEAT_FACTOR = 0.4;
const DAY_LABELS = ["Aujourd'hui", "Demain", "Après-demain"] as const;

export type AdviceSubject = {
  id: string;
  name: string;
  /** Priority score from `computePriorities` (0 when nothing is missing). */
  score: number;
  /** Current average on /20, null without grades. */
  average: number | null;
  /** The goal used for this subject (its own, else the overall one, else 10). */
  target: number;
  /** Day of its next exam (YYYY-MM-DD), null if none. */
  examOn: string | null;
};

export type AdviceKind = "exam" | "gap" | "discover" | "keep";

export type Advice = {
  subjectId: string;
  subjectName: string;
  minutes: number;
  kind: AdviceKind;
  reason: string;
};

export type DayAdvice = { date: string; label: string; items: Advice[] };

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

const fmt = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace(".", ",");

export function examIn(subject: AdviceSubject, date: string): number | null {
  return subject.examOn === null ? null : daysBetween(date, subject.examOn);
}

/** The weight of a subject on a day, before the variety rule; 0 means not advised that day. */
export function baseWeight(subject: AdviceSubject, date: string): number {
  const exam = examIn(subject, date);
  if (exam !== null && exam < 0) return 0;
  const soon = exam !== null && exam <= EXAM_WINDOW_DAYS;
  const boost = soon ? 1 + ((EXAM_WINDOW_DAYS - exam) / EXAM_WINDOW_DAYS) * 3 : 1;
  const score = subject.score > 0 ? subject.score : soon ? 0.05 : 0;
  return score * boost;
}

function reasonFor(subject: AdviceSubject, date: string): { kind: AdviceKind; reason: string } {
  const exam = examIn(subject, date);
  if (exam !== null && exam >= 0 && exam <= EXAM_WINDOW_DAYS) {
    if (exam === 0)
      return { kind: "exam", reason: "Examen ce jour-là : un dernier tour des points clés, sans t'épuiser." };
    if (exam === 1)
      return { kind: "exam", reason: "Examen le lendemain : revois l'essentiel et les exercices types." };
    return {
      kind: "exam",
      reason: `Examen ${exam} jours plus tard : un peu chaque jour vaut mieux qu'une veille chargée.`,
    };
  }
  if (subject.average === null)
    return { kind: "discover", reason: "Pas encore de note : un premier tour pour savoir où tu en es." };
  const gap = subject.target - subject.average;
  if (gap > 0)
    return {
      kind: "gap",
      reason: `Il te manque ${fmt(gap)} pt pour ton objectif de ${fmt(subject.target)} dans cette matière.`,
    };
  return { kind: "keep", reason: "Objectif atteint : une séance pour garder ton niveau." };
}

/** Splits `budget` minutes by weight, in steps of 5, at least MIN_ITEM_MINUTES each, summing to the budget. */
export function splitMinutes(budget: number, weights: readonly number[]): number[] {
  if (weights.length === 0) return [];
  const total = weights.reduce((s, w) => s + w, 0);
  const raw = weights.map((w) => Math.max(MIN_ITEM_MINUTES, Math.round(((w / total) * budget) / 5) * 5));
  const diff = budget - raw.reduce((s, m) => s + m, 0);
  raw[0] = Math.max(MIN_ITEM_MINUTES, raw[0]! + diff);
  return raw;
}

export function adviseNextDays({
  today,
  subjects,
  dailyGoalMinutes,
}: {
  today: string;
  subjects: readonly AdviceSubject[];
  dailyGoalMinutes: number;
}): DayAdvice[] {
  const budget = Math.max(MIN_ITEM_MINUTES, Math.round(dailyGoalMinutes / 5) * 5);
  const perDay = budget >= 2 * MIN_ITEM_MINUTES ? 2 : 1;
  let yesterday = new Set<string>();
  return Array.from({ length: ADVICE_DAYS }, (_, i) => {
    const date = addDays(today, i);
    const ranked = subjects
      .map((s) => {
        const exam = examIn(s, date);
        const repeatable = exam !== null && exam >= 0 && exam <= 2;
        const weight = baseWeight(s, date) * (yesterday.has(s.id) && !repeatable ? REPEAT_FACTOR : 1);
        return { s, weight };
      })
      .filter((x) => x.weight > 0)
      .sort((a, b) => b.weight - a.weight || a.s.name.localeCompare(b.s.name, "fr"))
      .slice(0, perDay);
    const minutes = splitMinutes(
      budget,
      ranked.map((x) => x.weight),
    );
    yesterday = new Set(ranked.map((x) => x.s.id));
    return {
      date,
      label: DAY_LABELS[i] ?? date,
      items: ranked.map((x, k) => ({
        subjectId: x.s.id,
        subjectName: x.s.name,
        minutes: minutes[k]!,
        ...reasonFor(x.s, date),
      })),
    };
  });
}
