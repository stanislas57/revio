/**
 * « Ta prochaine action » of the home (D-60): the data of the person turned into ONE thing to do, in few words (ten at most
 * per line, in « tu »). The rules, in order: no subject yet, a test within three days, a streak to keep, else a focus.
 */

export type NextActionInput = {
  /** Number of subjects that are not archived. */
  activeSubjects: number;
  /** The nearest test that has not passed (today included), if any. */
  nextExam: {
    title: string;
    examOn: string;
    inDays: number;
    subjectId: string | null;
    subjectName: string | null;
  } | null;
  streak: { currentDays: number; todayValidated: boolean; todayMinutes: number };
};

export type NextAction = {
  kind: "first-subject" | "exam" | "streak" | "focus";
  title: string;
  text: string;
  cta: { label: string; href: string };
};

const FOCUS = { label: "Lancer un focus", href: "/focus" } as const;
/** Minutes of revision suggested for a test: more when it is close. */
const EXAM_MINUTES_NEAR = 30;
const EXAM_MINUTES = 20;
/** Minutes of revision that validate a day of the streak. */
export const STREAK_DAY_MINUTES = 10;

const weekday = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "UTC" });

/** « aujourd'hui », « demain », or the day of the week (« jeudi »). */
export function whenLabel(examOn: string, inDays: number): string {
  if (inDays <= 0) return "aujourd'hui";
  if (inDays === 1) return "demain";
  return weekday.format(new Date(`${examOn}T00:00:00Z`));
}

export function nextAction({ activeSubjects, nextExam, streak }: NextActionInput): NextAction {
  if (activeSubjects === 0) {
    return {
      kind: "first-subject",
      title: "Ajoute ta première matière",
      text: "30 secondes, et Revio te dit quoi réviser.",
      cta: { label: "Ajouter ma matière", href: "/notes/importer#ajouter-matiere" },
    };
  }
  if (nextExam && nextExam.inDays >= 0 && nextExam.inDays <= 3) {
    const minutes = nextExam.inDays <= 1 ? EXAM_MINUTES_NEAR : EXAM_MINUTES;
    return {
      kind: "exam",
      title: nextExam.subjectName
        ? `Révise ${minutes} min de ${nextExam.subjectName}`
        : `Révise ${minutes} min pour ton contrôle`,
      text: `Ton ${nextExam.title} est ${whenLabel(nextExam.examOn, nextExam.inDays)}.`,
      cta: { ...FOCUS, href: nextExam.subjectId ? `/focus?matiere=${nextExam.subjectId}` : FOCUS.href },
    };
  }
  if (streak.currentDays >= 1 && !streak.todayValidated) {
    const rest = Math.max(1, STREAK_DAY_MINUTES - streak.todayMinutes);
    return {
      kind: "streak",
      title: "Valide ta série",
      text: `Encore ${rest} min pour garder tes ${streak.currentDays} jour${streak.currentDays > 1 ? "s" : ""}.`,
      cta: { ...FOCUS },
    };
  }
  return {
    kind: "focus",
    title: "Lance un focus",
    text: "Chaque minute te rapporte de l'XP.",
    cta: { ...FOCUS },
  };
}
