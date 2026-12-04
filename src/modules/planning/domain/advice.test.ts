import { describe, expect, it } from "vitest";
import { adviseNextDays, splitMinutes, type AdviceSubject } from "./advice";

const TODAY = "2026-12-04";
const subject = (over: Partial<AdviceSubject> & { id: string }): AdviceSubject => ({
  name: over.id,
  score: 0.5,
  average: 10,
  target: 12,
  examOn: null,
  ...over,
});

describe("adviseNextDays", () => {
  it("gives today, tomorrow and the day after", () => {
    const days = adviseNextDays({ today: TODAY, subjects: [subject({ id: "maths" })], dailyGoalMinutes: 30 });
    expect(days.map((d) => [d.date, d.label])).toEqual([
      ["2026-12-04", "Aujourd'hui"],
      ["2026-12-05", "Demain"],
      ["2026-12-06", "Après-demain"],
    ]);
  });

  it("shares the daily goal between the two most useful subjects, each at least 15 min", () => {
    const days = adviseNextDays({
      today: TODAY,
      subjects: [
        subject({ id: "maths", score: 0.9 }),
        subject({ id: "svt", score: 0.3 }),
        subject({ id: "hg", score: 0.1 }),
      ],
      dailyGoalMinutes: 60,
    });
    const first = days[0]!;
    expect(first.items.map((a) => a.subjectId)).toEqual(["maths", "svt"]);
    expect(first.items.reduce((s, a) => s + a.minutes, 0)).toBe(60);
    for (const day of days) for (const a of day.items) expect(a.minutes).toBeGreaterThanOrEqual(15);
    for (const day of days) for (const a of day.items) expect(a.minutes % 5).toBe(0);
  });

  it("puts a close exam first and says why", () => {
    const days = adviseNextDays({
      today: TODAY,
      subjects: [
        subject({ id: "maths", score: 0.6 }),
        subject({ id: "anglais", score: 0.2, examOn: "2026-12-05" }),
      ],
      dailyGoalMinutes: 40,
    });
    expect(days[0]!.items[0]).toMatchObject({ subjectId: "anglais", kind: "exam" });
    expect(days[0]!.items[0]!.reason).toContain("Examen le lendemain");
    expect(days[1]!.items[0]!.reason).toContain("Examen ce jour-là");
    // The exam is over the day after: the subject is no longer advised.
    expect(days[2]!.items.some((a) => a.subjectId === "anglais")).toBe(false);
  });

  it("varies the subjects from one day to the next", () => {
    const days = adviseNextDays({
      today: TODAY,
      subjects: [
        subject({ id: "a", score: 1 }),
        subject({ id: "b", score: 0.8 }),
        subject({ id: "c", score: 0.7 }),
      ],
      dailyGoalMinutes: 30,
    });
    expect(days[0]!.items.map((x) => x.subjectId)).toEqual(["a", "b"]);
    expect(days[1]!.items.map((x) => x.subjectId)).toContain("c");
  });

  it("keeps one subject a day when the goal is under 30 min", () => {
    const days = adviseNextDays({
      today: TODAY,
      subjects: [subject({ id: "a" }), subject({ id: "b" })],
      dailyGoalMinutes: 20,
    });
    for (const day of days) {
      expect(day.items).toHaveLength(1);
      expect(day.items[0]!.minutes).toBe(20);
    }
  });

  it("explains a missing grade and a gap to the goal", () => {
    const [today] = adviseNextDays({
      today: TODAY,
      subjects: [
        subject({ id: "new", average: null, score: 0.8 }),
        subject({ id: "gap", average: 9.5, target: 12, score: 0.6 }),
      ],
      dailyGoalMinutes: 30,
    });
    expect(today!.items[0]).toMatchObject({ subjectId: "new", kind: "discover" });
    expect(today!.items[1]).toMatchObject({ subjectId: "gap", kind: "gap" });
    expect(today!.items[1]!.reason).toBe("Il te manque 2,5 pt pour ton objectif de 12,0 dans cette matière.");
  });

  it("advises a subject with nothing missing only before its exam", () => {
    const done = subject({ id: "done", score: 0, average: 15, target: 12 });
    expect(adviseNextDays({ today: TODAY, subjects: [done], dailyGoalMinutes: 30 })[0]!.items).toEqual([]);
    const withExam = { ...done, examOn: "2026-12-08" };
    const [first] = adviseNextDays({ today: TODAY, subjects: [withExam], dailyGoalMinutes: 30 });
    expect(first!.items[0]).toMatchObject({ subjectId: "done", kind: "exam", minutes: 30 });
  });

  it("has nothing to advise without subjects", () => {
    const days = adviseNextDays({ today: TODAY, subjects: [], dailyGoalMinutes: 30 });
    expect(days.every((d) => d.items.length === 0)).toBe(true);
  });
});

describe("splitMinutes", () => {
  it("keeps the total, steps of 5 and the 15 min floor", () => {
    expect(splitMinutes(60, [3, 1])).toEqual([45, 15]);
    expect(splitMinutes(30, [9, 1])).toEqual([15, 15]);
    expect(splitMinutes(45, [1])).toEqual([45]);
    expect(splitMinutes(30, [])).toEqual([]);
  });
});
