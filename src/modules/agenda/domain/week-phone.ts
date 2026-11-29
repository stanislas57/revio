/**
 * Pure helpers of the week grid on a phone (D-46): the columns, their widths at a given zoom, and how overlapping
 * courses are laid out so that a name is never cut by a letter. Widths of words are ESTIMATES (an average letter of
 * the heading font), good enough to size a column; the browser does the real wrapping.
 */

import type { AgendaItem } from "./types";
import type { Block } from "./timetable";

/** Average width of a Space Grotesk bold letter, in em (estimate). */
export const CHAR_EM = 0.6;
/** Width (px) of the hour column. */
export const HOUR_COL = 28;
/** Under this lane width (px), overlapping courses are shown as one « N cours » block: the zoom separates them. */
export const CLUSTER_BELOW = 40;

export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Lines a title needs in `width` px when it wraps by words; a word longer than the line is reported as cut. */
export function wrapLines(title: string, width: number, fontPx: number): { lines: number; cut: boolean } {
  const per = Math.max(1, width / (fontPx * CHAR_EM));
  let lines = 1;
  let used = 0;
  let cut = false;
  for (const word of title.split(" ")) {
    if (word.length > per) cut = true;
    if (used === 0) used = word.length;
    else if (used + 1 + word.length <= per) used += 1 + word.length;
    else {
      lines += 1;
      used = word.length;
    }
  }
  return { lines: lines + (cut ? 1 : 0), cut };
}

const longestWord = (title: string) => Math.max(1, ...title.split(/[\s-]+/).map((w) => w.length));

/** Width a card needs so that its longest word is never cut, padding included. */
export const wordNeed = (title: string, fontPx: number) => longestWord(title) * fontPx * CHAR_EM + 12;

export type GroupedBlock = Block & { group: number };

/** The blocks of a day with the number of their group of overlapping items (blocks arrive sorted by start). */
export function groupBlocks(blocks: Block[]): GroupedBlock[] {
  let group = -1;
  let groupEnd = -1;
  return [...blocks]
    .sort((a, b) => a.start - b.start || a.end - b.end)
    .map((b) => {
      if (group < 0 || b.start >= groupEnd) {
        group += 1;
        groupEnd = b.end;
      } else groupEnd = Math.max(groupEnd, b.end);
      return { ...b, group };
    });
}

/** Width a day needs: in its busiest group, every lane wide enough for the longest word met there. */
export function dayNeed(
  blocks: GroupedBlock[],
  titleOf: (item: AgendaItem) => string,
  fontPx: number,
): number {
  let need = 0;
  for (const b of blocks) {
    const near = blocks.filter((q) => q.group === b.group);
    const widest = Math.max(...near.map((q) => wordNeed(titleOf(q.item), fontPx)));
    need = Math.max(need, b.lanes * widest);
  }
  return need;
}

export type PhoneItem =
  | { kind: "card"; block: GroupedBlock }
  | { kind: "cluster"; group: number; blocks: GroupedBlock[]; start: number; end: number };

/** Cards of a day; a group whose lanes are too narrow becomes one « N cours » block. */
export function clusterGroups(blocks: GroupedBlock[], colWidth: number): PhoneItem[] {
  const out: PhoneItem[] = [];
  const seen = new Set<number>();
  for (const b of blocks) {
    const tooNarrow = b.lanes > 1 && colWidth / b.lanes - 2 < CLUSTER_BELOW;
    if (!tooNarrow) {
      out.push({ kind: "card", block: b });
      continue;
    }
    if (seen.has(b.group)) continue;
    seen.add(b.group);
    const members = blocks.filter((q) => q.group === b.group);
    out.push({
      kind: "cluster",
      group: b.group,
      blocks: members,
      start: Math.min(...members.map((q) => q.start)),
      end: Math.max(...members.map((q) => q.end)),
    });
  }
  return out;
}

export type PhoneColumn = { left: number; width: number; widened: boolean };

/**
 * The columns at a zoom between 0 (the whole week in `avail` px) and 1. The week-end is a narrower band set apart when
 * the seven days show (`aside`); a column widens as the zoom grows, up to what its busiest group needs for whole words.
 * `needs[i]` is the width day `i` would need. Without zoom the columns simply share the width.
 */
export function columnLayout(opts: {
  avail: number;
  days: number;
  aside: boolean;
  zoomable: boolean;
  zoom: number;
  needs: number[];
}): { cols: PhoneColumn[]; total: number } {
  const { avail, days, aside, zoomable, zoom, needs } = opts;
  const z = zoomable ? zoom : 0;
  const gaps = (days - 1) * 2 + (aside ? 8 : 0);
  const ratio = aside ? lerp(0.9, 0.7, z) : 1;
  const units = 5 + (days - 5) * ratio;
  const fit = Math.max(30, (avail - HOUR_COL - gaps) / units);
  const maxCol = Math.max(200, fit * 1.2);
  const col = zoomable ? lerp(fit, maxCol, zoom) : fit;
  const widen = zoomable ? clamp(zoom * 3) : 0;
  const widths = Array.from({ length: days }, (_, i) => {
    const base = col * (i >= 5 && aside ? ratio : 1);
    const width = base + (Math.max(base, needs[i] ?? 0) - base) * widen;
    return { width, widened: width > base + 0.5 };
  });
  const cols = widths.reduce<PhoneColumn[]>((acc, w, i) => {
    const prev = acc[i - 1];
    const left = prev ? prev.left + prev.width + (i === 5 && aside ? 10 : 2) : HOUR_COL;
    return [...acc, { left, ...w }];
  }, []);
  const last = cols[cols.length - 1]!;
  return { cols, total: last.left + last.width };
}
