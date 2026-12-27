/**
 * « Mon jardin » (variant B, D-92): the trees of the current week day by day, and the next rare tree to aim for. Pure;
 * Revio convention, like the forest itself (D-70).
 */
import {
  RARE_SPECIES,
  SPECIES_NAMES,
  TREE_TIERS,
  treeSize,
  type Species,
  type Tree,
  type TreeSize,
} from "./forest";

type IsoDate = string;

function addDays(day: IsoDate, n: number): IsoDate {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Monday to Sunday of the week that holds `today`. */
export function weekDays(today: IsoDate): IsoDate[] {
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7; // 0 = Monday
  const monday = addDays(today, -weekday);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export type GardenDay = { day: IsoDate; minutes: number; trees: Tree[]; isToday: boolean; isFuture: boolean };
export type Garden = { days: GardenDay[]; minutes: number; trees: number };

/** The trees planted this week, day by day. */
export function weekGarden(trees: readonly Tree[], today: IsoDate): Garden {
  const days = weekDays(today).map((day) => {
    const planted = trees.filter((t) => t.day === day);
    return {
      day,
      minutes: planted.reduce((sum, t) => sum + t.minutes, 0),
      trees: planted,
      isToday: day === today,
      isFuture: day > today,
    };
  });
  return {
    days,
    minutes: days.reduce((sum, d) => sum + d.minutes, 0),
    trees: days.reduce((sum, d) => sum + d.trees.length, 0),
  };
}

export type NextRare = { species: Species; name: string; streakDays: number; daysLeft: number };

/**
 * The next rare tree: the first one whose streak is still ahead. A rare tree is planted on the day the streak REACHES
 * its length; past the longest one there is no next.
 */
export function nextRare(currentStreak: number): NextRare | null {
  const next = RARE_SPECIES.find((r) => r.streakDays > currentStreak);
  return next
    ? {
        species: next.species,
        name: SPECIES_NAMES[next.species],
        streakDays: next.streakDays,
        daysLeft: next.streakDays - currentStreak,
      }
    : null;
}

/** The tree a planned session grows if it is completed; null for the free stopwatch (it depends on the time). */
export function treeForPlan(plannedMinutes: number | null): TreeSize | null {
  return plannedMinutes === null ? null : treeSize(plannedMinutes * 60, plannedMinutes);
}

/** Minutes needed for the smallest tree (the free stopwatch). */
export const FIRST_TREE_MINUTES = TREE_TIERS[0]!.minutes;

/** The week goal of the forest card: the daily goal of the settings, seven times (Revio convention). */
export function weekGoalMinutes(dailyGoalMinutes: number): number {
  return Math.max(0, Math.round(dailyGoalMinutes)) * 7;
}

export type RareStatus = {
  species: Species;
  name: string;
  streakDays: number;
  planted: number;
  daysLeft: number;
};

/** Each rare tree: how many are planted, and the streak days still missing to plant the next one. */
export function rareStatus(trees: readonly Tree[], currentStreak: number): RareStatus[] {
  return RARE_SPECIES.map(({ species, streakDays }) => ({
    species,
    name: SPECIES_NAMES[species],
    streakDays,
    planted: trees.filter((t) => t.species === species).length,
    daysLeft: Math.max(0, streakDays - currentStreak),
  }));
}
