/**
 * « Ma forêt » (D-70): every finished study session plants one tree, sized by the time studied. Revio convention.
 * The forest is DERIVED from the finished sessions: nothing is stored, nothing is written by the client.
 */

import type { IsoDate } from "@/lib/contracts";
import { EARLY_STOP_GRACE_SECONDS } from "@/modules/focus/domain/stakes";
import { localDate, minutesByDay } from "@/modules/gamification/domain/streak";
import { XP_RULES } from "@/modules/gamification/domain/xp";

export type TreeSize = "sprout" | "tree" | "big";
export type Species = "oak" | "cherry" | "maple" | "sequoia";

/** From the smallest to the largest: minutes of study needed (pauses excluded). */
export const TREE_TIERS: readonly { size: TreeSize; minutes: number }[] = [
  { size: "sprout", minutes: 10 },
  { size: "tree", minutes: 25 },
  { size: "big", minutes: 45 },
];

/** The first tree of the day on which the streak REACHES this many days is a rare one. */
export const RARE_SPECIES: readonly { streakDays: number; species: Species }[] = [
  { streakDays: 3, species: "cherry" },
  { streakDays: 7, species: "maple" },
  { streakDays: 21, species: "sequoia" },
];

export const SIZE_NAMES: Record<TreeSize, string> = { sprout: "Pousse", tree: "Arbuste", big: "Arbre" };

/** The four stages seen while a session runs: the seed, then the three sizes (same thresholds). */
export const GROWTH_STAGES: readonly { size: TreeSize | null; name: string; minutes: number }[] = [
  { size: null, name: "Graine", minutes: 0 },
  ...TREE_TIERS.map((t) => ({ size: t.size, name: SIZE_NAMES[t.size], minutes: t.minutes })),
];
export const SPECIES_NAMES: Record<Species, string> = {
  oak: "Chêne",
  cherry: "Cerisier",
  maple: "Érable rouge",
  sequoia: "Séquoia",
};

/** Seconds that count for the size: within the last minute of a planned session, the planned time counts (D-66). */
function countedSeconds(seconds: number, plannedMinutes: number | null): number {
  if (!plannedMinutes) return seconds;
  const planned = plannedMinutes * 60;
  return seconds >= planned - EARLY_STOP_GRACE_SECONDS ? Math.max(seconds, planned) : seconds;
}

/** The tree earned by a session of this length, or null when it is too short. */
export function treeSize(seconds: number, plannedMinutes: number | null = null): TreeSize | null {
  const counted = countedSeconds(seconds, plannedMinutes);
  return [...TREE_TIERS].reverse().find((t) => counted >= t.minutes * 60)?.size ?? null;
}

/** The next size to reach during a session and the minutes left (rounded up), or null for a big tree. */
export function nextTier(seconds: number): { size: TreeSize; minutesLeft: number } | null {
  const next = TREE_TIERS.find((t) => seconds < t.minutes * 60);
  return next ? { size: next.size, minutesLeft: Math.ceil((next.minutes * 60 - seconds) / 60) } : null;
}

/**
 * Where the running session is among the four stages: the index of the current stage (0 = seed) and how far it is
 * towards the next one (0 to 1), null once the last stage is reached.
 */
export function growthProgress(
  seconds: number,
  plannedMinutes: number | null = null,
): { stage: number; toNext: number | null } {
  const size = treeSize(seconds, plannedMinutes);
  const stage = GROWTH_STAGES.findIndex((s) => s.size === size);
  const next = GROWTH_STAGES[stage + 1];
  if (!next) return { stage, toNext: null };
  const from = GROWTH_STAGES[stage].minutes * 60;
  const toNext = Math.min(1, Math.max(0, (seconds - from) / (next.minutes * 60 - from)));
  return { stage, toNext };
}

export type ForestSession = {
  id: string;
  endedAt: string;
  /** Actual study time, pauses excluded. */
  seconds: number;
  plannedMinutes: number | null;
  subjectName: string | null;
};

export type Tree = {
  sessionId: string;
  day: IsoDate;
  minutes: number;
  size: TreeSize;
  species: Species;
  subjectName: string | null;
};

function previousDay(day: IsoDate): IsoDate {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** For each validated day (D-15), how long the streak was on that day. */
function streakByDay(sessions: readonly ForestSession[], timeZone: string): Map<IsoDate, number> {
  const validated = [...minutesByDay(sessions, timeZone)]
    .filter(([, minutes]) => minutes >= XP_RULES.streakDayMinutes)
    .map(([day]) => day)
    .sort();
  const run = new Map<IsoDate, number>();
  for (const day of validated) run.set(day, (run.get(previousDay(day)) ?? 0) + 1);
  return run;
}

/** All the trees of the finished sessions given, the most recent first. */
export function buildForest(sessions: readonly ForestSession[], timeZone: string): Tree[] {
  const streaks = streakByDay(sessions, timeZone);
  const planted = new Set<IsoDate>();
  const trees: Tree[] = [];
  const oldestFirst = [...sessions].sort(
    (a, b) => Date.parse(a.endedAt) - Date.parse(b.endedAt) || a.id.localeCompare(b.id),
  );
  for (const s of oldestFirst) {
    const size = treeSize(s.seconds, s.plannedMinutes);
    if (!size) continue;
    const day = localDate(s.endedAt, timeZone);
    const rare = planted.has(day)
      ? undefined
      : RARE_SPECIES.find((r) => r.streakDays === streaks.get(day))?.species;
    planted.add(day);
    trees.push({
      sessionId: s.id,
      day,
      minutes: Math.floor(countedSeconds(s.seconds, s.plannedMinutes) / 60),
      size,
      species: rare ?? "oak",
      subjectName: s.subjectName,
    });
  }
  return trees.reverse();
}

/** Trees grouped by month ("YYYY-MM"), keeping the order given. */
export function groupByMonth(trees: readonly Tree[]): { month: string; trees: Tree[] }[] {
  const groups: { month: string; trees: Tree[] }[] = [];
  for (const tree of trees) {
    const month = tree.day.slice(0, 7);
    const last = groups.at(-1);
    if (last?.month === month) last.trees.push(tree);
    else groups.push({ month, trees: [tree] });
  }
  return groups;
}
