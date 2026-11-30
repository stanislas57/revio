/**
 * Pure helpers of the playful event form (D-53): the time slider, the little calendar and the ready-made titles.
 * Times are minutes since midnight in the person's wall clock ("HH:MM" outside); an event cannot pass midnight.
 */

import { addDays, daysBetween, startOfWeek, weekdayIndex } from "./dates";
import { toMinutes, toTime } from "./timetable";
import type { EventKind } from "./types";

/** The slider moves by a quarter of an hour. */
export const STEP = 15;
export const DAY_END = 24 * 60;
/** What a new event starts with: an hour at 18:00 (revision time). */
export const DEFAULT_RANGE = { start: 18 * 60, end: 19 * 60 } as const;

export type TimeRange = { start: number; end: number };

const snap = (m: number) => Math.round(m / STEP) * STEP;

/** « 14 h 30 », « 9 h », « 0 h ». */
export function hourLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}

/** « 1 h 30 », « 45 min », « 2 h ». */
export function spanLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}

/** The slider range of an event, from its "HH:MM" times (snapped to the step); the default one when it has none. */
export function rangeOf(startTime: string | null, endTime: string | null): TimeRange {
  if (startTime === null || endTime === null) return { ...DEFAULT_RANGE };
  const start = Math.min(DAY_END - STEP, Math.max(0, snap(toMinutes(startTime.slice(0, 5)))));
  const end = Math.min(DAY_END, Math.max(start + STEP, snap(toMinutes(endTime.slice(0, 5)))));
  return { start, end };
}

/** Moves the start; the end follows when it would not stay after it (never before + one step, never past midnight). */
export function moveStart(range: TimeRange, start: number): TimeRange {
  const s = Math.min(DAY_END - STEP, Math.max(0, snap(start)));
  return { start: s, end: Math.max(range.end, s + STEP) };
}

/** Moves the end; the start follows when it would not stay before it. */
export function moveEnd(range: TimeRange, end: number): TimeRange {
  const e = Math.min(DAY_END, Math.max(STEP, snap(end)));
  return { start: Math.min(range.start, e - STEP), end: e };
}

/** "HH:MM" for the form's payload ("24:00" cannot be written: the end of the day is "23:59"). */
export const asTime = (minutes: number): string => (minutes >= DAY_END ? "23:59" : toTime(minutes));

export type PickerDay = { iso: string; day: number; inDays: number; weekend: boolean };

/** `weeks` rows of seven days (Monday first) from the Monday of the week of `from`. `inDays` is counted from `today`. */
export function calendarRows(from: string, weeks: number, today: string): PickerDay[][] {
  const first = startOfWeek(from);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const iso = addDays(first, w * 7 + d);
      return { iso, day: Number(iso.slice(8)), inDays: daysBetween(today, iso), weekend: d >= 5 };
    }),
  );
}

/** The ready-made days: today, tomorrow, the day after, the coming Saturday. */
export function quickDays(today: string): { label: string; iso: string }[] {
  const w = weekdayIndex(today);
  return [
    { label: "Aujourd'hui", iso: today },
    { label: "Demain", iso: addDays(today, 1) },
    { label: "Après-demain", iso: addDays(today, 2) },
    { label: "Ce week-end", iso: w >= 5 ? today : addDays(today, 5 - w) },
  ];
}

/** The ready-made ends of a series, counted from its first day; a series lasts a year at most (366 days). */
export function repeatChoices(startsOn: string): { label: string; iso: string }[] {
  return [
    { label: "4 semaines", iso: addDays(startsOn, 28) },
    { label: "3 mois", iso: addDays(startsOn, 91) },
    { label: "6 mois", iso: addDays(startsOn, 182) },
    { label: "1 an", iso: addDays(startsOn, 364) },
  ];
}

/** « inDays » as words: « aujourd'hui », « demain », « dans 5 jours », « il y a 2 jours ». */
export function inDaysLabel(n: number): string {
  if (n === 0) return "aujourd'hui";
  if (n === 1) return "demain";
  if (n === -1) return "hier";
  return n > 0 ? `dans ${n} jours` : `il y a ${-n} jours`;
}

const KIND_TITLES: Record<EventKind, string> = {
  study: "Révision",
  class: "Cours",
  unavailable: "Indisponible",
  other: "Événement",
};

/** The title Revio proposes: « Révision Maths », « Cours Maths », « Indisponible »; the person may change it. */
export function suggestTitle(kind: EventKind, subjectName: string | null): string {
  const base = KIND_TITLES[kind];
  return subjectName && kind !== "unavailable" ? `${base} ${subjectName}` : base;
}
