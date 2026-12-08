import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  GROUP_MESSAGE_MAX_LENGTH,
  GROUP_MESSAGES_SHOWN,
  ago,
  groupMessageBodySchema,
} from "./group-messages";

describe("groupMessageBodySchema", () => {
  it("trims and accepts a short message", () => {
    expect(groupMessageBodySchema.parse("  On s'y met à 18 h ?  ")).toBe("On s'y met à 18 h ?");
  });

  it("refuses an empty message, a too long one and a link", () => {
    expect(groupMessageBodySchema.safeParse("   ").success).toBe(false);
    expect(groupMessageBodySchema.safeParse("a".repeat(GROUP_MESSAGE_MAX_LENGTH + 1)).success).toBe(false);
    expect(groupMessageBodySchema.safeParse("a".repeat(GROUP_MESSAGE_MAX_LENGTH)).success).toBe(true);
    expect(groupMessageBodySchema.safeParse("va sur discord.gg/abc").success).toBe(false);
    expect(groupMessageBodySchema.safeParse("https://exemple.org").success).toBe(false);
  });

  it("matches the limits of the database", () => {
    const sql = readFileSync(
      join(process.cwd(), "supabase/migrations/20261208110000_group_messages.sql"),
      "utf8",
    );
    expect(sql).toContain(`char_length(body) <= ${GROUP_MESSAGE_MAX_LENGTH}`);
    expect(sql).toContain(`limit ${GROUP_MESSAGES_SHOWN}`);
  });
});

describe("ago", () => {
  const now = Date.parse("2026-12-08T12:00:00Z");
  it("says how long ago, in French", () => {
    expect(ago("2026-12-08T11:59:45Z", now)).toBe("à l'instant");
    expect(ago("2026-12-08T11:55:00Z", now)).toBe("il y a 5 minutes");
    expect(ago("2026-12-08T09:00:00Z", now)).toBe("il y a 3 heures");
    expect(ago("2026-12-07T12:00:00Z", now)).toBe("hier");
  });
  it("never goes into the future", () => {
    expect(ago("2026-12-08T12:05:00Z", now)).toBe("à l'instant");
  });
});
