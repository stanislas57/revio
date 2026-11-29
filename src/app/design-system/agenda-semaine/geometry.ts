import { SAMPLE_EVENTS, type SampleEvent } from "./sample-data";

export const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

export const toTime = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export type Placed = {
  event: SampleEvent;
  start: number;
  end: number;
  lane: number;
  lanes: number;
  group: number;
};

/** Side-by-side lanes for the events of one day that overlap in time. */
export function placeDay(events: SampleEvent[]): Placed[] {
  const timed = events
    .map((event) => ({ event, start: toMin(event.start), end: toMin(event.end) }))
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const out: Placed[] = [];
  let group: Placed[] = [];
  let groupEnd = -1;
  let groupId = -1;
  const flush = () => {
    const lanes = group.reduce((m, b) => Math.max(m, b.lane + 1), 1);
    for (const b of group) b.lanes = lanes;
    out.push(...group);
    group = [];
  };
  for (const e of timed) {
    if (group.length === 0 || e.start >= groupEnd) {
      flush();
      groupId += 1;
    }
    const used = new Set(group.filter((b) => b.end > e.start).map((b) => b.lane));
    let lane = 0;
    while (used.has(lane)) lane++;
    group.push({ ...e, lane, lanes: 1, group: groupId });
    groupEnd = Math.max(groupEnd, e.end);
  }
  flush();
  return out;
}

/** Average width of a Space Grotesk bold letter, in em (measured by eye; the prototype only needs an estimate). */
export const CHAR_EM = 0.6;

export const longestWord = (title: string) => Math.max(...title.split(/[\s-]+/).map((w) => w.length));

/** Lines a title needs in `width` px when it wraps by words (a word longer than the width is reported as cut). */
export function wrap(title: string, width: number, fontPx: number): { lines: number; cut: boolean } {
  const char = fontPx * CHAR_EM;
  const per = Math.max(1, width / char);
  let lines = 1;
  let used = 0;
  let cut = false;
  for (const word of title.split(" ")) {
    const len = word.length;
    if (len > per) cut = true;
    if (used === 0) used = len;
    else if (used + 1 + len <= per) used += 1 + len;
    else {
      lines += 1;
      used = len;
    }
  }
  return { lines: lines + (cut ? 1 : 0), cut };
}

/** Width a card needs so that its longest word is never cut, padding included. */
export const wordNeed = (title: string, fontPx: number) => longestWord(title) * fontPx * CHAR_EM + 12;

/** Width a day needs: in its busiest group of overlapping events, every lane wide enough for the longest word met there. */
export function dayNeed(day: number, fontPx: number): number {
  const placed = placeDay(SAMPLE_EVENTS.filter((e) => e.day === day));
  let need = 0;
  for (const p of placed) {
    const near = placed.filter((q) => q.start < p.end && p.start < q.end);
    const widest = Math.max(...near.map((q) => wordNeed(q.event.title, fontPx)));
    need = Math.max(need, p.lanes * widest);
  }
  return need;
}
