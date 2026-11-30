import { describe, expect, it } from "vitest";
import { canCheck, checkKey } from "./checks";

const item = { source: "event", kind: "class", date: "2026-12-01", startTime: "10:00" } as const;
const today = "2026-12-01";

describe("canCheck", () => {
  it("allows a class or a revision that has started", () => {
    expect(canCheck(item, today, 600)).toBe(true);
    expect(canCheck({ ...item, kind: "study" }, today, 700)).toBe(true);
    expect(canCheck({ ...item, date: "2026-11-30", startTime: "23:00" }, today, 0)).toBe(true);
    expect(canCheck({ ...item, startTime: null }, today, 0)).toBe(true);
  });
  it("refuses what has not started", () => {
    expect(canCheck(item, today, 599)).toBe(false);
    expect(canCheck({ ...item, date: "2026-12-02", startTime: null }, today, 1439)).toBe(false);
  });
  it("refuses exams and the other kinds", () => {
    expect(canCheck({ ...item, source: "exam", kind: "exam" }, today, 700)).toBe(false);
    expect(canCheck({ ...item, kind: "unavailable" }, today, 700)).toBe(false);
    expect(canCheck({ ...item, kind: "other" }, today, 700)).toBe(false);
  });
  it("keys a check by event and day", () => {
    expect(checkKey("e1", "2026-12-01")).toBe("e1:2026-12-01");
  });
});
