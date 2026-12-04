import { describe, expect, it } from "vitest";
import { buildDashboard } from "@/modules/academic/domain/dashboard";
import type { Exam, Grade, Subject } from "@/modules/academic/domain/types";
import { adviceSubjects } from "./advice-inputs";
import { adviseNextDays } from "./advice";

const grade = (subjectId: string, value: number): Grade => ({
  id: `${subjectId}-${value}`,
  subjectId,
  label: null,
  value,
  maxValue: 20,
  coefficient: 1,
  gradedOn: null,
  kind: "other",
});
const subject = (id: string, extra: Partial<Subject> = {}): Subject => ({
  id,
  name: id,
  coefficient: 1,
  color: null,
  kind: null,
  teachingUnit: null,
  semester: "S1",
  targetAverage: null,
  archived: false,
  isTemplate: false,
  grades: [],
  ...extra,
});
const exam = (id: string, subjectId: string, examOn: string): Exam => ({
  id,
  subjectId,
  title: "Contrôle",
  examOn,
  startTime: null,
  endTime: null,
  createdAt: "2026-11-01T00:00:00Z",
});

describe("adviceSubjects", () => {
  const dashboard = buildDashboard({
    today: "2026-12-04",
    targetAverage: 12,
    subjects: [
      subject("maths", { coefficient: 4, grades: [grade("maths", 8)] }),
      subject("anglais", { coefficient: 2, targetAverage: 15, grades: [grade("anglais", 16)] }),
      subject("sport", { coefficient: 0, grades: [grade("sport", 5)] }),
      subject("old", { archived: true, grades: [grade("old", 2)] }),
      subject("histoire"),
    ],
    exams: [
      exam("e2", "anglais", "2026-12-20"),
      exam("e1", "anglais", "2026-12-06"),
      exam("e0", "maths", "2026-12-01"),
    ],
  });
  const subjects = adviceSubjects(dashboard);

  it("keeps the active subjects that count, with their average, goal and next exam to come", () => {
    expect(subjects.map((s) => s.id).sort()).toEqual(["anglais", "histoire", "maths"]);
    const byId = new Map(subjects.map((s) => [s.id, s]));
    expect(byId.get("maths")).toMatchObject({ average: 8, target: 12, examOn: null });
    expect(byId.get("anglais")).toMatchObject({ average: 16, target: 15, examOn: "2026-12-06" });
    expect(byId.get("histoire")).toMatchObject({ average: null, target: 12, examOn: null });
    expect(byId.get("maths")!.score).toBeGreaterThan(0);
  });

  it("falls back to 10 without any goal", () => {
    const d = buildDashboard({
      today: "2026-12-04",
      targetAverage: null,
      subjects: [subject("svt")],
      exams: [],
    });
    expect(adviceSubjects(d)[0]).toMatchObject({ target: 10 });
  });

  it("feeds adviseNextDays: the subject behind its goal comes first today", () => {
    const days = adviseNextDays({ today: "2026-12-04", subjects, dailyGoalMinutes: 30 });
    expect(days[0]!.items[0]!.subjectId).toBe("maths");
  });
});
