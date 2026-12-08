import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GROUP_EMOJIS, createGroupSchema, groupEmojiLabel, progressSegments, toGroupEmoji } from "./groups";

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

describe("group emoji", () => {
  it("is optional and taken from the list only", () => {
    expect(createGroupSchema.parse({ name: "Prépa bac", goalHours: 10 }).emoji).toBeNull();
    expect(createGroupSchema.parse({ name: "Prépa bac", goalHours: 10, emoji: "🚀" }).emoji).toBe("🚀");
    expect(createGroupSchema.safeParse({ name: "Prépa bac", goalHours: 10, emoji: "💩" }).success).toBe(
      false,
    );
    expect(createGroupSchema.safeParse({ name: "Prépa bac", goalHours: 10, emoji: "abc" }).success).toBe(
      false,
    );
  });

  it("never shows a value outside the list", () => {
    expect(toGroupEmoji("🦉")).toBe("🦉");
    expect(toGroupEmoji("<b>")).toBeNull();
    expect(toGroupEmoji(null)).toBeNull();
  });

  it("has a distinct spoken name for each emoji", () => {
    const labels = GROUP_EMOJIS.map((e) => groupEmojiLabel(e.emoji));
    expect(new Set(labels).size).toBe(GROUP_EMOJIS.length);
    expect(labels.every((l) => l.length > 0)).toBe(true);
  });

  it("is the same list as the database check", () => {
    const sql = readFileSync(
      join(process.cwd(), "supabase/migrations/20261208100000_group_emoji.sql"),
      "utf8",
    );
    const check = sql.match(/emoji in \(([^)]*)\)/)?.[1] ?? "";
    const inDb = [...check.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(inDb).toEqual(GROUP_EMOJIS.map((e) => e.emoji));
  });
});
