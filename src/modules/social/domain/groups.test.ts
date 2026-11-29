import { describe, expect, it } from "vitest";
import { createGroupSchema, progressSegments } from "./groups";

describe("progressSegments", () => {
  it("gives each member their share of the goal", () => {
    expect(progressSegments([300, 150], 600)).toEqual([50, 25]);
  });

  it("never overflows the bar beyond the goal", () => {
    const parts = progressSegments([600, 600], 600);
    expect(parts).toEqual([50, 50]);
  });

  it("is empty without any minute", () => {
    expect(progressSegments([0, 0], 600)).toEqual([0, 0]);
  });
});

describe("createGroupSchema", () => {
  it("accepts a name and a goal", () => {
    expect(createGroupSchema.parse({ name: "  Prépa bac SES ", goalHours: 10 }).name).toBe("Prépa bac SES");
  });

  it("rejects short names, links and goals out of range", () => {
    expect(createGroupSchema.safeParse({ name: "ab", goalHours: 10 }).success).toBe(false);
    expect(createGroupSchema.safeParse({ name: "discord.gg/abc", goalHours: 10 }).success).toBe(false);
    expect(createGroupSchema.safeParse({ name: "Groupe", goalHours: 0 }).success).toBe(false);
    expect(createGroupSchema.safeParse({ name: "Groupe", goalHours: Number.NaN }).success).toBe(false);
  });
});
