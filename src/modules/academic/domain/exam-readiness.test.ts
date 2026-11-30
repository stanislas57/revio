import { describe, expect, it } from "vitest";
import { examReadiness, type ReadinessExam, type StudiedSession } from "./exam-readiness";

const exam: ReadinessExam = {
  id: "e1",
  subjectId: "maths",
  examOn: "2026-12-14",
  createdAt: "2026-12-01T10:00:00Z",
  createdOn: "2026-12-01",
};
const weekly = new Map([["maths", 120]]);
const session = (minutes: number, over: Partial<StudiedSession> = {}): StudiedSession => ({
  subjectId: "maths",
  endedAt: "2026-12-02T17:00:00Z",
  minutes,
  ...over,
});
const of = (sessions: StudiedSession[], e = exam, w = weekly) => examReadiness([e], w, sessions).get(e.id);

describe("examReadiness", () => {
  it("compares the minutes done with the weekly share over the days until the exam", () => {
    // 14 days (both counted) at 120 min a week = 240 min advised.
    expect(of([session(45), session(15)])).toEqual({ percent: 25, doneMinutes: 60, targetMinutes: 240 });
    expect(of([])).toMatchObject({ percent: 0, doneMinutes: 0 });
  });
  it("rounds down and stops at 100", () => {
    expect(of([session(239)])?.percent).toBe(99);
    expect(of([session(500)])?.percent).toBe(100);
  });
  it("ignores other subjects and sessions finished before the exam was added", () => {
    const before = session(60, { endedAt: "2026-12-01T09:59:59Z" });
    const other = session(60, { subjectId: "svt" });
    // The database writes instants with an offset: they are compared as instants, not as text.
    const sameInstant = session(24, { endedAt: "2026-12-01T10:00:00+00:00" });
    expect(of([before, other, sameInstant])?.doneMinutes).toBe(24);
  });
  it("counts at least one day when the exam is the day it was added", () => {
    expect(of([], { ...exam, examOn: "2026-12-01" }, new Map([["maths", 140]]))?.targetMinutes).toBe(20);
  });
  it("says nothing without a subject or without advised time", () => {
    expect(of([session(30)], { ...exam, subjectId: null })).toBeUndefined();
    expect(of([session(30)], exam, new Map())).toBeUndefined();
    expect(of([session(30)], exam, new Map([["maths", 0]]))).toBeUndefined();
  });
});
