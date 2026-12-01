/** « Valider mes cours » (D-61): which cards can be checked. Pure. */

import { toMinutes } from "./timetable";
import type { AgendaItem } from "./types";

export const checkKey = (eventId: string, date: string) => `${eventId}:${date}`;

/** A class or a revision of the person that has started: a past day, or today from its start (all day: all of today). */
export function canCheck(
  item: Pick<AgendaItem, "source" | "kind" | "date" | "startTime">,
  today: string,
  nowMinutes: number,
): boolean {
  if (item.source !== "event" || (item.kind !== "class" && item.kind !== "study")) return false;
  if (item.date !== today) return item.date < today;
  return item.startTime === null || toMinutes(item.startTime) <= nowMinutes;
}
