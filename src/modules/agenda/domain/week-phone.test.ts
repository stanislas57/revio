import { describe, expect, it } from "vitest";
import { clusterGroups, columnLayout, dayNeed, groupBlocks, wrapLines, wordNeed } from "./week-phone";
import { layoutBlocks } from "./timetable";
import type { AgendaItem } from "./types";

const item = (key: string, title: string, startTime: string, endTime: string): AgendaItem => ({
  key,
  source: "event",
  id: key,
  date: "2026-11-25",
  title,
  kind: "class",
  subjectId: null,
  startTime,
  endTime,
  recurring: false,
  location: null,
  planStatus: null,
  planReason: null,
});

const wednesday = [
  item("a", "Mathématiques", "09:00", "11:00"),
  item("b", "Physique-Chimie", "09:30", "11:00"),
  item("c", "Anglais LVA", "10:00", "11:30"),
  item("d", "Philosophie", "14:00", "15:00"),
];
const titleOf = (i: AgendaItem) => i.title;

describe("groupBlocks", () => {
  it("numbers the groups of overlapping items", () => {
    const blocks = groupBlocks(layoutBlocks(wednesday));
    expect(blocks.map((b) => [b.item.key, b.group])).toEqual([
      ["a", 0],
      ["b", 0],
      ["c", 0],
      ["d", 1],
    ]);
    expect(blocks.find((b) => b.item.key === "a")?.lanes).toBe(3);
  });

  it("starts a new group when an item starts exactly when the others end", () => {
    const blocks = groupBlocks(
      layoutBlocks([item("x", "Maths", "08:00", "10:00"), item("y", "Anglais", "10:00", "11:00")]),
    );
    expect(blocks.map((b) => b.group)).toEqual([0, 1]);
  });
});

describe("clusterGroups", () => {
  const blocks = groupBlocks(layoutBlocks(wednesday));

  it("keeps the cards side by side while a lane is wide enough", () => {
    expect(clusterGroups(blocks, 300).every((i) => i.kind === "card")).toBe(true);
  });

  it("turns a group into one block when the lanes are too narrow, and leaves the other cards", () => {
    const items = clusterGroups(blocks, 52);
    const clusters = items.filter((i) => i.kind === "cluster");
    expect(clusters).toHaveLength(1);
    expect(clusters[0]).toMatchObject({ kind: "cluster", start: 9 * 60, end: 11 * 60 + 30 });
    expect(clusters[0]?.kind === "cluster" && clusters[0].blocks).toHaveLength(3);
    expect(items.filter((i) => i.kind === "card")).toHaveLength(1);
  });

  it("never groups a lone card, however narrow", () => {
    const lone = groupBlocks(layoutBlocks([item("p", "Maths", "08:00", "09:00")]));
    expect(clusterGroups(lone, 20)[0]?.kind).toBe("card");
  });
});

describe("dayNeed and wrapLines", () => {
  it("needs three lanes wide enough for the longest word of the group", () => {
    const blocks = groupBlocks(layoutBlocks(wednesday));
    expect(dayNeed(blocks, titleOf, 12)).toBeCloseTo(3 * wordNeed("Mathématiques", 12), 5);
  });

  it("wraps by words and reports a word that cannot fit", () => {
    expect(wrapLines("Éducation physique et sportive", 120, 12).lines).toBeGreaterThan(1);
    expect(wrapLines("Mathématiques", 30, 12).cut).toBe(true);
    expect(wrapLines("Maths", 200, 12)).toEqual({ lines: 1, cut: false });
  });
});

describe("columnLayout", () => {
  const base = { days: 7, aside: true, zoomable: true, needs: [0, 0, 280, 0, 0, 0, 0] };

  it("fits the whole week in the screen at zoom 0, with the week-end narrower and set apart", () => {
    const { cols, total } = columnLayout({ ...base, avail: 375, zoom: 0 });
    expect(total).toBeLessThanOrEqual(375);
    expect(cols).toHaveLength(7);
    expect(cols[5]!.width).toBeLessThan(cols[4]!.width);
    expect(cols[5]!.left - (cols[4]!.left + cols[4]!.width)).toBe(10);
  });

  it("widens a busy day, growing with the zoom, until the words fit", () => {
    const wide = columnLayout({ ...base, avail: 375, zoom: 0.5 });
    expect(wide.cols[2]!.widened).toBe(true);
    expect(wide.cols[2]!.width).toBeGreaterThanOrEqual(280);
    expect(wide.total).toBeGreaterThan(375);
  });

  it("gets wider as the zoom grows and the five days share the screen at zoom 0", () => {
    const one = columnLayout({ ...base, avail: 375, zoom: 1 });
    const half = columnLayout({ ...base, avail: 375, zoom: 0.5 });
    expect(one.total).toBeGreaterThan(half.total);
    const five = columnLayout({ avail: 375, days: 5, aside: false, zoomable: true, zoom: 0, needs: [] });
    expect(five.total).toBeLessThanOrEqual(375);
    expect(five.cols[0]!.width).toBeGreaterThan(
      columnLayout({ ...base, avail: 375, zoom: 0 }).cols[0]!.width,
    );
  });

  it("does not widen without zoom", () => {
    const { total } = columnLayout({ ...base, zoomable: false, avail: 375, zoom: 1 });
    expect(total).toBeLessThanOrEqual(375);
  });
});
