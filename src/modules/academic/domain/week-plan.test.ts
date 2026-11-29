import { describe, expect, it } from "vitest";
import type { AgendaItem } from "@/modules/agenda/domain/types";
import { planWeek, splitIntoBlocks } from "./week-plan";

const days = [
  "2026-11-30",
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
  "2026-12-05",
  "2026-12-06",
];
const item = (date: string, kind: AgendaItem["kind"], a: string | null, b: string | null): AgendaItem =>
  ({
    key: `${date}${a}`,
    id: `${date}${a}`,
    source: "event",
    date,
    kind,
    title: kind,
    startTime: a,
    endTime: b,
    subjectId: null,
    recurring: false,
    location: null,
    planStatus: null,
    planReason: null,
  }) as AgendaItem;
const week = (...items: AgendaItem[]) => {
  const m = new Map<string, AgendaItem[]>();
  for (const i of items) m.set(i.date, [...(m.get(i.date) ?? []), i]);
  return m;
};
const base = { days, today: "2026-11-30", nowMinutes: 8 * 60 };

describe("splitIntoBlocks", () => {
  it("cuts at 90 minutes and joins a remainder under 30", () => {
    expect(splitIntoBlocks(120)).toEqual([90, 30]);
    expect(splitIntoBlocks(100)).toEqual([100]);
    expect(splitIntoBlocks(45)).toEqual([45]);
    expect(splitIntoBlocks(0)).toEqual([]);
  });
});

describe("planWeek", () => {
  it("places every minute when the week is empty, never on the rest day", () => {
    const plan = planWeek({
      ...base,
      byDay: week(),
      allocations: [
        { id: "m", name: "Maths", minutes: 120 },
        { id: "p", name: "Philo", minutes: 90 },
      ],
    });
    const minutes = plan.blocks.reduce(
      (n, b) =>
        n +
        (Number(b.endTime.slice(0, 2)) * 60 + Number(b.endTime.slice(3))) -
        (Number(b.startTime.slice(0, 2)) * 60 + Number(b.startTime.slice(3))),
      0,
    );
    expect(minutes).toBe(210);
    expect(plan.unplaced).toEqual([]);
    expect(plan.blocks.every((b) => b.date !== "2026-12-06")).toBe(true);
  });

  it("starts after the last class, never on top of an item, never past 21 h", () => {
    const plan = planWeek({
      ...base,
      byDay: week(
        item("2026-11-30", "class", "08:00", "17:30"),
        item("2026-12-01", "other", "10:00", "12:00"),
      ),
      allocations: [{ id: "m", name: "Maths", minutes: 60 }],
    });
    const b = plan.blocks[0]!;
    // The least loaded day on a tie is the earliest: Monday, after the class (17:30).
    expect(b.date).toBe("2026-11-30");
    expect(b.startTime).toBe("17:30");
    expect(b.endTime <= "21:00").toBe(true);
  });

  it("keeps the daily ceiling of 3 h and reports what found no room", () => {
    const plan = planWeek({
      ...base,
      today: "2026-12-04",
      byDay: week(),
      // From Friday only Friday and Saturday are usable (Sunday rests): 2 × 180 = 360 minutes at most.
      allocations: [{ id: "m", name: "Maths", minutes: 600 }],
    });
    const planned = plan.blocks.length;
    expect(planned).toBeGreaterThan(0);
    expect(plan.unplaced[0]?.minutes).toBeGreaterThanOrEqual(600 - 360);
  });

  it("does not plan in the past: today starts after now", () => {
    const plan = planWeek({
      ...base,
      nowMinutes: 15 * 60 + 40,
      byDay: week(),
      allocations: [{ id: "m", name: "Maths", minutes: 45 }],
    });
    const today = plan.blocks.filter((b) => b.date === "2026-11-30");
    expect(today.every((b) => b.startTime >= "16:00")).toBe(true);
  });

  it("spreads two blocks of the same subject over two days when it can", () => {
    const plan = planWeek({
      ...base,
      byDay: week(),
      allocations: [{ id: "m", name: "Maths", minutes: 180 }],
    });
    expect(new Set(plan.blocks.map((b) => b.date)).size).toBe(plan.blocks.length);
  });
});
