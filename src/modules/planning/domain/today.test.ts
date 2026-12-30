import { describe, expect, it } from "vitest";
import { dailyGoalLine, examLabel, greetingName, nextAction } from "./today";
import type { Priority } from "./tonight";

const p = (over: Partial<Priority>): Priority => ({
  id: "x",
  name: "Maths",
  average: 9.5,
  target: 12,
  examInDays: null,
  level: "soon",
  urgency: 0.5,
  ...over,
});

describe("nextAction (D-127)", () => {
  it("picks the most urgent subject, 25 min, with the exam and the gap", () => {
    const a = nextAction([
      p({ id: "a", name: "Physique", level: "soon" }),
      p({ id: "b", examInDays: 2, level: "urgent" }),
    ]);
    expect(a).toMatchObject({ subjectId: "b", subjectName: "Maths", minutes: 25, level: "urgent" });
    expect(a.reason).toBe("Examen dans 2 jours · tu es à 9,5, ton objectif 12");
  });

  it("takes a coming subject for 20 min when nothing is urgent", () => {
    const a = nextAction([p({ id: "ok", level: "ok" }), p({ id: "s", average: null, level: "soon" })]);
    expect(a).toMatchObject({ subjectId: "s", minutes: 20, reason: "pas encore de note" });
  });

  it("offers a free 15 min when every subject is on target, or when there is none", () => {
    expect(nextAction([p({ level: "ok" })])).toMatchObject({ subjectId: null, minutes: 15, level: "free" });
    expect(nextAction([]).reason).toContain("planter un arbre");
  });
});

describe("labels", () => {
  it("says when the exam is", () => {
    expect(examLabel(null)).toBeNull();
    expect(examLabel(0)).toBe("Examen aujourd'hui");
    expect(examLabel(1)).toBe("Examen demain");
    expect(examLabel(5)).toBe("Examen dans 5 jours");
  });

  it("greets by the first name, else the username", () => {
    expect(greetingName("Léa Martin", "lea")).toBe("Léa");
    expect(greetingName("  ", "lea")).toBe("lea");
    expect(greetingName("", null)).toBeNull();
  });

  it("tells what is left of the daily goal", () => {
    expect(dailyGoalLine(20, 45, 4)).toBe("Encore 25 min pour garder ta série 🔥");
    expect(dailyGoalLine(20, 45, 0)).toBe("Encore 25 min pour ton objectif du jour");
    expect(dailyGoalLine(50, 45, 4)).toBe("Objectif du jour atteint 🎉");
  });
});
