import { describe, expect, it } from "vitest";
import { addDays, calendarWeeks, examTitle, inDaysLabel, quickDates, weekdayIndex } from "./exam-picker";

describe("examTitle", () => {
  it("writes the kind and the subject, with the elision", () => {
    expect(examTitle("DS", "Maths")).toBe("DS de Maths");
    expect(examTitle("Oral", "Anglais")).toBe("Oral d'Anglais");
    expect(examTitle("Contrôle", "Histoire-Géo")).toBe("Contrôle d'Histoire-Géo");
    expect(examTitle("Partiel", "Éco")).toBe("Partiel d'Éco");
  });
  it("is the kind alone without a subject", () => {
    expect(examTitle("Bac blanc", null)).toBe("Bac blanc");
  });
});

describe("calendarWeeks", () => {
  // 2026-12-02 is a Wednesday.
  const weeks = calendarWeeks("2026-12-02", 3);
  it("gives Monday-first rows starting with the week of today", () => {
    expect(weeks).toHaveLength(3);
    expect(weeks[0]![0]!.iso).toBe("2026-11-30");
    expect(weeks[0]![6]!.iso).toBe("2026-12-06");
    expect(weeks[2]![6]!.iso).toBe("2026-12-20");
  });
  it("marks the days before today as past and the week-end", () => {
    const [mon, tue, wed] = weeks[0]!;
    expect([mon!.past, tue!.past, wed!.past]).toEqual([true, true, false]);
    expect(wed!.inDays).toBe(0);
    expect(weeks[0]!.map((d) => d.weekend)).toEqual([false, false, false, false, false, true, true]);
  });
  it("crosses the end of the year", () => {
    const w = calendarWeeks("2026-12-30", 2);
    expect(w[1]![0]!.iso).toBe("2027-01-04");
  });
});

describe("dates", () => {
  it("adds days and finds the weekday", () => {
    expect(addDays("2026-02-27", 2)).toBe("2026-03-01");
    expect(weekdayIndex("2026-12-07")).toBe(0);
    expect(weekdayIndex("2026-12-13")).toBe(6);
  });
  it("proposes ready-made days", () => {
    expect(quickDates("2026-12-02").map((q) => q.iso)).toEqual([
      "2026-12-03",
      "2026-12-05",
      "2026-12-09",
      "2026-12-16",
    ]);
  });
  it("labels the countdown", () => {
    expect([0, 1, 5].map(inDaysLabel)).toEqual(["aujourd'hui", "demain", "dans 5 jours"]);
  });
});
