import { describe, expect, it } from "vitest";
import { nextAction, whenLabel, type NextActionInput } from "./next-action";

const base: NextActionInput = {
  activeSubjects: 3,
  nextExam: null,
  streak: { currentDays: 0, todayValidated: false, todayMinutes: 0 },
};
const exam = (inDays: number, over: Partial<NonNullable<NextActionInput["nextExam"]>> = {}) => ({
  title: "DS de Maths",
  examOn: "2026-12-03", // a Thursday
  inDays,
  subjectId: "sub-1",
  subjectName: "Maths",
  ...over,
});
const words = (s: string) => s.trim().split(/\s+/).length;

describe("nextAction", () => {
  it("asks for a first subject when there is none", () => {
    const a = nextAction({ ...base, activeSubjects: 0, nextExam: exam(1) });
    expect(a.kind).toBe("first-subject");
    expect(a.cta.href).toBe("/notes/importer#ajouter-matiere");
  });

  it("puts a test within three days first, with the subject and the day", () => {
    const a = nextAction({ ...base, nextExam: exam(2) });
    expect(a.kind).toBe("exam");
    expect(a.title).toBe("Révise 20 min de Maths");
    expect(a.text).toBe("Ton DS de Maths est jeudi.");
    expect(a.cta).toEqual({ label: "Lancer un focus", href: "/focus?matiere=sub-1" });
  });

  it("suggests more time the closer the test", () => {
    expect(nextAction({ ...base, nextExam: exam(1) }).title).toBe("Révise 30 min de Maths");
    expect(nextAction({ ...base, nextExam: exam(0) }).text).toBe("Ton DS de Maths est aujourd'hui.");
    expect(nextAction({ ...base, nextExam: exam(1) }).text).toBe("Ton DS de Maths est demain.");
  });

  it("handles a test without a subject", () => {
    const a = nextAction({ ...base, nextExam: exam(2, { subjectId: null, subjectName: null }) });
    expect(a.title).toBe("Révise 20 min pour ton contrôle");
    expect(a.cta.href).toBe("/focus");
  });

  it("ignores a test that is further than three days", () => {
    expect(nextAction({ ...base, nextExam: exam(4) }).kind).toBe("focus");
  });

  it("asks to keep the streak when it is alive and today is not validated", () => {
    const a = nextAction({ ...base, streak: { currentDays: 5, todayValidated: false, todayMinutes: 4 } });
    expect(a.kind).toBe("streak");
    expect(a.text).toBe("Encore 6 min pour garder tes 5 jours.");
    expect(
      nextAction({ ...base, streak: { currentDays: 1, todayValidated: false, todayMinutes: 0 } }).text,
    ).toBe("Encore 10 min pour garder tes 1 jour.");
  });

  it("falls back to a focus when nothing is urgent", () => {
    expect(nextAction(base).kind).toBe("focus");
    expect(
      nextAction({ ...base, streak: { currentDays: 5, todayValidated: true, todayMinutes: 12 } }).kind,
    ).toBe("focus");
  });

  it("writes ten words at most per line, whatever the case", () => {
    const cases = [
      nextAction({ ...base, activeSubjects: 0 }),
      nextAction({ ...base, nextExam: exam(1, { title: "Contrôle de Physique-Chimie" }) }),
      nextAction({ ...base, streak: { currentDays: 12, todayValidated: false, todayMinutes: 0 } }),
      nextAction(base),
    ];
    for (const c of cases) {
      expect(words(c.title), c.title).toBeLessThanOrEqual(10);
      expect(words(c.text), c.text).toBeLessThanOrEqual(10);
    }
  });
});

describe("whenLabel", () => {
  it("says today, tomorrow, or the weekday", () => {
    expect(whenLabel("2026-12-03", 0)).toBe("aujourd'hui");
    expect(whenLabel("2026-12-03", 1)).toBe("demain");
    expect(whenLabel("2026-12-03", 3)).toBe("jeudi");
  });
});
