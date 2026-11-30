import { describe, expect, it } from "vitest";
import { examSchema } from "../schemas";
import { formatHours } from "./format";

const exam = { title: "DS de Maths", examOn: "2026-12-10" };

describe("examSchema hours", () => {
  it("accepts no hours, empty hours or both", () => {
    expect(examSchema.parse(exam)).toMatchObject({ startTime: null, endTime: null });
    expect(examSchema.parse({ ...exam, startTime: "", endTime: "" })).toMatchObject({ startTime: null });
    expect(examSchema.parse({ ...exam, startTime: "08:00", endTime: "10:00" })).toMatchObject({
      startTime: "08:00",
      endTime: "10:00",
    });
  });
  it("refuses one hour alone, an end that is not after the start, or a malformed hour", () => {
    for (const hours of [
      { startTime: "08:00" },
      { endTime: "10:00" },
      { startTime: "10:00", endTime: "10:00" },
      { startTime: "10:00", endTime: "08:00" },
      { startTime: "8h", endTime: "10:00" },
      { startTime: "08:00", endTime: "24:00" },
    ]) {
      expect(examSchema.safeParse({ ...exam, ...hours }).success, JSON.stringify(hours)).toBe(false);
    }
  });
});

describe("formatHours", () => {
  it("writes a range, from HH:MM or the database's HH:MM:SS", () => {
    expect(formatHours("08:00", "10:00")).toBe("8:00 – 10:00");
    expect(formatHours("13:30:00", "15:00:00")).toBe("13:30 – 15:00");
  });
  it("is null when the hours are not known", () => {
    expect(formatHours(null, null)).toBeNull();
  });
});
