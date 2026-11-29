/**
 * Puts the minutes of « Répartir mon temps » into the free time of the week, as revision blocks. Pure and
 * deterministic, a SUGGESTION: Revio does not know when the person works best, it only avoids what the agenda holds.
 *
 * Revio conventions (not an official method), the same ones the free-slot suggestions use:
 *  - revision between 8 h and 21 h, never in the past, never over another timed item;
 *  - at most 3 h of revision a day, counting what the agenda already holds;
 *  - the last day of the week (Sunday) is left empty: one day of rest;
 *  - a block lasts 90 minutes at most (a shorter one when fewer minutes remain, never under 30);
 *  - on a day with classes revision starts after the last class (not before 16 h), otherwise from 10 h.
 */

import {
  SLOT_DAY_END,
  SLOT_DAY_START,
  SLOT_DAY_STUDY_CEILING,
  durationMinutes,
  toMinutes,
  toTime,
} from "@/modules/agenda/domain/timetable";
import type { AgendaItem } from "@/modules/agenda/domain/types";

export const BLOCK_MAX = 90;
export const BLOCK_MIN = 30;
/** Revision on a day with classes does not start before this (minutes since midnight). */
const AFTER_CLASS_FLOOR = 16 * 60;
/** On a day without classes it starts from this. */
const FREE_DAY_START = 10 * 60;

export type PlanInput = { id: string; name: string; minutes: number };
export type PlannedBlock = {
  date: string;
  startTime: string;
  endTime: string;
  subjectId: string;
  name: string;
};
export type WeekPlan = {
  blocks: PlannedBlock[];
  /** Minutes that found no room (the agenda is full or the daily ceiling is reached). */
  unplaced: { id: string; name: string; minutes: number }[];
};

type Interval = [number, number];

function busyOf(items: AgendaItem[]): Interval[] {
  return items
    .filter((i) => i.startTime !== null && i.endTime !== null && durationMinutes(i) > 0)
    .map((i): Interval => [toMinutes(i.startTime!), toMinutes(i.endTime!)]);
}

/** The first start (multiple of 5) from `from` where `length` minutes fit before 21 h without touching `busy`. */
function firstFit(busy: Interval[], from: number, length: number): number | null {
  let start = Math.ceil(Math.max(from, SLOT_DAY_START) / 5) * 5;
  const sorted = [...busy].sort((a, b) => a[0] - b[0]);
  for (;;) {
    if (start + length > SLOT_DAY_END) return null;
    const clash = sorted.find(([a, b]) => a < start + length && b > start);
    if (!clash) return start;
    start = Math.ceil(clash[1] / 5) * 5;
  }
}

/** Splits minutes into blocks of at most 90 and at least 30 (a short remainder joins the previous block). */
export function splitIntoBlocks(minutes: number): number[] {
  const blocks: number[] = [];
  let left = Math.floor(minutes / 5) * 5;
  while (left > 0) {
    const take = Math.min(left, BLOCK_MAX);
    blocks.push(take);
    left -= take;
  }
  if (blocks.length > 1 && blocks[blocks.length - 1]! < BLOCK_MIN) {
    const last = blocks.pop()!;
    blocks[blocks.length - 1]! += last;
  }
  return blocks;
}

export function planWeek(input: {
  allocations: readonly PlanInput[];
  /** The days of the week, in order. The last one is the rest day. */
  days: readonly string[];
  byDay: Map<string, AgendaItem[]>;
  today: string;
  nowMinutes: number;
}): WeekPlan {
  const { allocations, days, byDay, today, nowMinutes } = input;
  const rest = days[days.length - 1];
  const eligible = days.filter((d) => d >= today && d !== rest);
  const busy = new Map(days.map((d) => [d, busyOf(byDay.get(d) ?? [])]));
  const study = new Map(
    days.map((d) => [
      d,
      (byDay.get(d) ?? []).filter((i) => i.kind === "study").reduce((n, i) => n + durationMinutes(i), 0),
    ]),
  );
  const startOf = (d: string): number => {
    const classes = (byDay.get(d) ?? []).filter(
      (i) => i.kind === "class" && i.startTime !== null && i.endTime !== null,
    );
    const base =
      classes.length === 0
        ? FREE_DAY_START
        : Math.max(AFTER_CLASS_FLOOR, ...classes.map((i) => toMinutes(i.endTime!)));
    // Today: never before now (rounded up to the next quarter of an hour).
    return d === today ? Math.max(base, Math.ceil((nowMinutes + 15) / 15) * 15) : base;
  };

  const blocks: PlannedBlock[] = [];
  const unplaced: WeekPlan["unplaced"] = [];
  const perDaySubject = new Set<string>();

  for (const a of allocations) {
    let missing = 0;
    for (const length of splitIntoBlocks(a.minutes)) {
      // The day with the least revision first, a day that already has this subject last, earliest day on a tie.
      const candidates = eligible
        .filter((d) => (study.get(d) ?? 0) + length <= SLOT_DAY_STUDY_CEILING)
        .map((d) => ({ d, at: firstFit(busy.get(d)!, startOf(d), length) }))
        .filter((c): c is { d: string; at: number } => c.at !== null)
        .sort(
          (x, y) =>
            Number(perDaySubject.has(`${x.d}|${a.id}`)) - Number(perDaySubject.has(`${y.d}|${a.id}`)) ||
            (study.get(x.d) ?? 0) - (study.get(y.d) ?? 0) ||
            x.d.localeCompare(y.d),
        );
      const pick = candidates[0];
      if (!pick) {
        missing += length;
        continue;
      }
      blocks.push({
        date: pick.d,
        startTime: toTime(pick.at),
        endTime: toTime(pick.at + length),
        subjectId: a.id,
        name: a.name,
      });
      busy.get(pick.d)!.push([pick.at, pick.at + length]);
      study.set(pick.d, (study.get(pick.d) ?? 0) + length);
      perDaySubject.add(`${pick.d}|${a.id}`);
    }
    if (missing > 0) unplaced.push({ id: a.id, name: a.name, minutes: missing });
  }
  blocks.sort((x, y) => x.date.localeCompare(y.date) || x.startTime.localeCompare(y.startTime));
  return { blocks, unplaced };
}
