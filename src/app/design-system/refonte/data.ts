/**
 * Prototype only: invented data (every screen that shows it carries <MockBadge />). Averages use the Revio
 * convention (weighted mean on 20, each grade coefficient 1 here): never an official rule of a school.
 */

export type DemoGrade = { id: string; label: string; value: number; date: string; imported?: boolean };
export type DemoSubject = {
  id: string;
  name: string;
  emoji: string;
  coefficient: number;
  target: number;
  hue: "violet" | "magenta" | "lime" | "blue" | "deep";
  grades: DemoGrade[];
};

export const DEMO_SUBJECTS: DemoSubject[] = [
  {
    id: "maths",
    name: "Mathématiques",
    emoji: "📐",
    coefficient: 4,
    target: 14,
    hue: "violet",
    grades: [
      { id: "m1", label: "Contrôle 1", value: 11, date: "2026-09-26", imported: true },
      { id: "m2", label: "Devoir maison", value: 14, date: "2026-10-14", imported: true },
      { id: "m3", label: "Contrôle 2", value: 12.5, date: "2026-11-08" },
      { id: "m4", label: "Interro", value: 15, date: "2026-12-04" },
    ],
  },
  {
    id: "francais",
    name: "Français",
    emoji: "📖",
    coefficient: 3,
    target: 13,
    hue: "magenta",
    grades: [
      { id: "f1", label: "Dissertation", value: 13, date: "2026-10-03", imported: true },
      { id: "f2", label: "Oral", value: 12, date: "2026-11-21" },
    ],
  },
  {
    id: "anglais",
    name: "Anglais",
    emoji: "🌍",
    coefficient: 2,
    target: 15,
    hue: "blue",
    grades: [
      { id: "a1", label: "Compréhension", value: 16, date: "2026-10-10", imported: true },
      { id: "a2", label: "Expression", value: 15.5, date: "2026-12-01" },
    ],
  },
  {
    id: "svt",
    name: "SVT",
    emoji: "🧪",
    coefficient: 2,
    target: 12,
    hue: "lime",
    grades: [
      { id: "s1", label: "TP", value: 9, date: "2026-10-17" },
      { id: "s2", label: "Contrôle", value: 12, date: "2026-11-28" },
    ],
  },
];

export const DEMO_GOAL = 14;

/** Monthly general average, for the "over time" view. */
export const DEMO_HISTORY: { month: string; value: number }[] = [
  { month: "sept.", value: 12.1 },
  { month: "oct.", value: 12.8 },
  { month: "nov.", value: 13.2 },
  { month: "déc.", value: 13.6 },
];

export const DEMO_IMPORT = { file: "bulletin-T1.pdf", date: "12 octobre", grades: 4, subjects: 3 };

export type DemoFriend = {
  id: string;
  name: string;
  initials: string;
  tone: number;
  live?: number;
  level: number;
};

export const DEMO_BUDDY = {
  name: "Inès",
  initials: "IN",
  streak: 6,
  liveMinutes: 18,
  nextMeeting: "Mardi · 18:00",
  week: [true, true, false, true, true, true, false],
};

export const DEMO_FRIENDS: DemoFriend[] = [
  { id: "leo", name: "Léo", initials: "LÉ", tone: 0, live: 32, level: 4 },
  { id: "sacha", name: "Sacha", initials: "SA", tone: 1, level: 6 },
  { id: "nora", name: "Nora", initials: "NO", tone: 2, live: 7, level: 3 },
  { id: "mael", name: "Maël", initials: "MA", tone: 3, level: 2 },
];

export const DEMO_GROUP = { name: "Prépa bac", emoji: "🚀", members: 5, progress: 7.5, goal: 10 };

export const DEMO_FOREST = { trees: 12, minutesThisWeek: 200, goalMinutes: 300 };

const round1 = (n: number) => Math.round(n * 10) / 10;

export function subjectAverage(s: Pick<DemoSubject, "grades">): number | null {
  if (s.grades.length === 0) return null;
  return round1(s.grades.reduce((sum, g) => sum + g.value, 0) / s.grades.length);
}

export function generalAverage(subjects: DemoSubject[]): number | null {
  let sum = 0;
  let weight = 0;
  for (const s of subjects) {
    const avg = subjectAverage(s);
    if (avg === null || s.coefficient === 0) continue;
    sum += avg * s.coefficient;
    weight += s.coefficient;
  }
  return weight === 0 ? null : round1(sum / weight);
}

/** The next grade that brings the subject average to its target (Revio convention), or null if out of reach. */
export function gradeToAim(s: DemoSubject): number | null {
  const n = s.grades.length;
  const sum = s.grades.reduce((acc, g) => acc + g.value, 0);
  const needed = round1(s.target * (n + 1) - sum);
  if (needed > 20) return null;
  return Math.max(0, needed);
}

/** "Et si j'avais X ?": the subject and general averages with one more grade. */
export function whatIf(subjects: DemoSubject[], subjectId: string, value: number) {
  const next = subjects.map((s) =>
    s.id === subjectId
      ? { ...s, grades: [...s.grades, { id: "what-if", label: "Hypothèse", value, date: "" }] }
      : s,
  );
  const subject = next.find((s) => s.id === subjectId);
  return { subject: subject ? subjectAverage(subject) : null, general: generalAverage(next) };
}

export const fr = (n: number | null) =>
  n === null ? "—" : n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

/** "2026-11-08" → "8 novembre", without Date (same result on the server and in the browser). */
export function dayMonth(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1] ?? ""}`.trim();
}

/* ---------- Réviser et forêt (current Revio rules, a Revio convention) ---------- */

export type TreeKind = "pousse" | "arbuste" | "arbre" | "cerisier" | "erable" | "sequoia";

export const TREE_EMOJI: Record<TreeKind, string> = {
  pousse: "🌱",
  arbuste: "🌿",
  arbre: "🌳",
  cerisier: "🌸",
  erable: "🍁",
  sequoia: "🌲",
};

export const TREE_NAME: Record<TreeKind, string> = {
  pousse: "Pousse",
  arbuste: "Arbuste",
  arbre: "Arbre",
  cerisier: "Cerisier",
  erable: "Érable rouge",
  sequoia: "Séquoia",
};

/** The tree a finished session plants: pousse from 10 min, arbuste from 25, arbre from 45 (none below 10). */
export function treeFor(minutes: number): TreeKind | null {
  if (minutes >= 45) return "arbre";
  if (minutes >= 25) return "arbuste";
  if (minutes >= 10) return "pousse";
  return null;
}

/** Rare trees unlocked by the streak (day 3, 7, 21). */
export const RARE_TREES: { kind: TreeKind; day: number }[] = [
  { kind: "cerisier", day: 3 },
  { kind: "erable", day: 7 },
  { kind: "sequoia", day: 21 },
];

export const DEMO_STREAK = 6;

export const DEMO_TREES: TreeKind[] = [
  "arbre",
  "arbuste",
  "pousse",
  "arbre",
  "cerisier",
  "arbuste",
  "arbuste",
  "arbre",
  "pousse",
  "arbuste",
  "arbre",
  "arbuste",
];

/** The subject Revio suggests first: the furthest below its target (Revio convention, never an obligation). */
export function suggestedSubject(subjects: DemoSubject[]): DemoSubject | undefined {
  let best: DemoSubject | undefined;
  let gap = -Infinity;
  for (const s of subjects) {
    const g = s.target - (subjectAverage(s) ?? 0);
    if (g > gap) {
      gap = g;
      best = s;
    }
  }
  return best;
}
