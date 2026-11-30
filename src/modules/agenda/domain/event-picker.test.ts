import { describe, expect, it } from "vitest";
import {
  asTime,
  calendarRows,
  hourLabel,
  inDaysLabel,
  moveEnd,
  moveStart,
  quickDays,
  rangeOf,
  repeatChoices,
  spanLabel,
  suggestTitle,
} from "./event-picker";

describe("time slider", () => {
  it("writes hours and spans", () => {
    expect([hourLabel(0), hourLabel(540), hourLabel(870), hourLabel(1425)]).toEqual([
      "0 h",
      "9 h",
      "14 h 30",
      "23 h 45",
    ]);
    expect([spanLabel(45), spanLabel(60), spanLabel(90)]).toEqual(["45 min", "1 h", "1 h 30"]);
  });
  it("reads an event, snapped to a quarter of an hour, or gives the default", () => {
    expect(rangeOf("08:05:00", "10:00:00")).toEqual({ start: 480, end: 600 });
    expect(rangeOf(null, null)).toEqual({ start: 1080, end: 1140 });
    // An event shorter than a step keeps one step.
    expect(rangeOf("10:00", "10:05")).toEqual({ start: 600, end: 615 });
  });
  it("moves the start and pushes the end when needed", () => {
    expect(moveStart({ start: 600, end: 660 }, 630)).toEqual({ start: 630, end: 660 });
    expect(moveStart({ start: 600, end: 660 }, 700)).toEqual({ start: 705, end: 720 });
    expect(moveStart({ start: 600, end: 660 }, 9999)).toEqual({ start: 1425, end: 1440 });
  });
  it("moves the end and pulls the start when needed", () => {
    expect(moveEnd({ start: 600, end: 660 }, 720)).toEqual({ start: 600, end: 720 });
    expect(moveEnd({ start: 600, end: 660 }, 540)).toEqual({ start: 525, end: 540 });
    expect(moveEnd({ start: 600, end: 660 }, 0)).toEqual({ start: 0, end: 15 });
  });
  it("never writes 24:00", () => {
    expect([asTime(0), asTime(615), asTime(1440)]).toEqual(["00:00", "10:15", "23:59"]);
  });
});

describe("calendar", () => {
  it("gives Monday-first rows from the week of the date, counting days from today", () => {
    const rows = calendarRows("2026-12-02", 2, "2026-12-02");
    expect(rows[0]![0]!.iso).toBe("2026-11-30");
    expect(rows[1]![6]!.iso).toBe("2026-12-13");
    expect(rows[0]![2]!.inDays).toBe(0);
    expect(rows[0]![0]!.inDays).toBe(-2);
    expect(rows[0]!.map((d) => d.weekend)).toEqual([false, false, false, false, false, true, true]);
  });
  it("proposes ready-made days and the ends of a series (a year at most)", () => {
    expect(quickDays("2026-12-02").map((q) => q.iso)).toEqual([
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ]);
    expect(quickDays("2026-12-06")[3]!.iso).toBe("2026-12-06"); // a Sunday: the week-end is today
    expect(repeatChoices("2026-12-07").map((r) => r.iso)).toEqual([
      "2027-01-04",
      "2027-03-08",
      "2027-06-07",
      "2027-12-06",
    ]);
    expect(repeatChoices("2026-12-07")[3]!.iso <= "2027-12-08").toBe(true);
  });
  it("labels the countdown", () => {
    expect([0, 1, -1, 5, -3].map(inDaysLabel)).toEqual([
      "aujourd'hui",
      "demain",
      "hier",
      "dans 5 jours",
      "il y a 3 jours",
    ]);
  });
});

describe("suggestTitle", () => {
  it("builds a title from the kind and the subject", () => {
    expect(suggestTitle("study", "Maths")).toBe("Révision Maths");
    expect(suggestTitle("class", "SVT")).toBe("Cours SVT");
    expect(suggestTitle("unavailable", "Maths")).toBe("Indisponible");
    expect(suggestTitle("other", null)).toBe("Événement");
  });
});
