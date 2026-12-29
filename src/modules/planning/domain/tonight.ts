/**
 * « Réviser » in zen mode (D-118): the subjects ranked by priority, and the evening Revio organises. Pure and
 * deterministic, from the same inputs as the advice of D-84. A Revio convention, not an official method:
 *
 *  - priority = the advice weight of today (points missing to the goal, boosted by an exam within 7 days);
 *  - « urgent »: an exam within 2 days, or 2 points or more missing; « bientôt »: something missing or an exam within
 *    7 days; « ok » otherwise;
 *  - the evening starts with the most urgent subject while one is fresh, has a short pause, switches subject to keep
 *    attention, and ends with a short recap of the first subject.
 */
import { baseWeight, examIn, EXAM_WINDOW_DAYS, type AdviceSubject } from "./advice";

export type PriorityLevel = "urgent" | "soon" | "ok";

export type Priority = {
  id: string;
  name: string;
  average: number | null;
  target: number;
  /** Days until the next exam (0 = today), null without one within reach. */
  examInDays: number | null;
  level: PriorityLevel;
  /** 0..1, for the gauge: the weight against the heaviest subject (a sliver at least when something is missing). */
  urgency: number;
};

function levelOf(s: AdviceSubject, exam: number | null): PriorityLevel {
  const gap = s.average === null ? 0 : s.target - s.average;
  if ((exam !== null && exam <= 2) || gap >= 2) return "urgent";
  if (gap > 0 || (exam !== null && exam <= EXAM_WINDOW_DAYS) || s.average === null) return "soon";
  return "ok";
}

/** Every subject, the most urgent first (ties: name). */
export function rankPriorities(subjects: readonly AdviceSubject[], today: string): Priority[] {
  const rows = subjects.map((s) => {
    const raw = examIn(s, today);
    const exam = raw !== null && raw >= 0 ? raw : null;
    return { s, exam, weight: baseWeight(s, today), level: levelOf(s, exam) };
  });
  const max = Math.max(0, ...rows.map((r) => r.weight));
  const rank: Record<PriorityLevel, number> = { urgent: 0, soon: 1, ok: 2 };
  return rows
    .sort(
      (a, b) =>
        rank[a.level] - rank[b.level] || b.weight - a.weight || a.s.name.localeCompare(b.s.name, "fr"),
    )
    .map(({ s, exam, weight, level }) => ({
      id: s.id,
      name: s.name,
      average: s.average,
      target: s.target,
      examInDays: exam,
      level,
      urgency: level === "ok" ? 0.08 : max > 0 ? Math.max(0.15, weight / max) : 0.15,
    }));
}

/** The lengths of an evening, in minutes. */
export const EVENING_LENGTHS = [30, 55, 75] as const;
export type EveningLength = (typeof EVENING_LENGTHS)[number];

export type EveningBlock =
  | { kind: "study"; subjectId: string | null; subjectName: string | null; minutes: number; what: string }
  | { kind: "pause"; minutes: number; what: string };

const PAUSE = "Pause : lève-toi, bois de l'eau, pas d'écran.";

function studyWhat(p: Priority | undefined): string {
  if (!p) return "Révision libre : ce que tu as en cours.";
  if (p.examInDays === 0) return "Examen aujourd'hui : un dernier tour des points clés.";
  if (p.examInDays === 1) return "Examen demain : l'essentiel et les exercices types.";
  if (p.examInDays !== null) return `Examen dans ${p.examInDays} jours : un peu chaque jour.`;
  if (p.average === null) return "Pas encore de note : un premier tour.";
  if (p.level === "ok") return "Objectif atteint : garde ton niveau.";
  return "Le plus loin de ton objectif.";
}

const study = (p: Priority | undefined, minutes: number, what = studyWhat(p)): EveningBlock => ({
  kind: "study",
  subjectId: p?.id ?? null,
  subjectName: p?.name ?? null,
  minutes,
  what,
});

/**
 * The evening, block by block. The first subject is the most urgent; the second is another subject when there is one
 * (to vary), else the same; the recap is on the first subject.
 */
export function planEvening(priorities: readonly Priority[], length: EveningLength): EveningBlock[] {
  const [first, second = first, third = first] = priorities;
  const recap = study(first, 5, "Récap flash : redis l'essentiel sans regarder tes notes.");
  const pause = { kind: "pause", minutes: 5, what: PAUSE } as const;
  if (length === 30) return [study(first, 25), recap];
  if (length === 55) return [study(first, 25), pause, study(second, 20), recap];
  return [study(first, 25), pause, study(second, 20), pause, study(third, 15), recap];
}

export const eveningMinutes = (blocks: readonly EveningBlock[]) => blocks.reduce((n, b) => n + b.minutes, 0);
