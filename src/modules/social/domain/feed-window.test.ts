import { describe, expect, it } from "vitest";
import { FEED_TTL_HOURS, feedSince, isInFeed } from "./feed-window";

describe("feed window (D-125)", () => {
  const now = new Date("2026-12-30T12:00:00.000Z");

  it("keeps posts for 24 hours", () => {
    expect(FEED_TTL_HOURS).toBe(24);
    expect(feedSince(now)).toBe("2026-12-29T12:00:00.000Z");
  });

  it("shows a post published 23 h 59 ago and hides one published 24 h ago or more", () => {
    expect(isInFeed("2026-12-29T12:01:00.000Z", now)).toBe(true);
    expect(isInFeed("2026-12-30T11:59:00.000Z", now)).toBe(true);
    expect(isInFeed("2026-12-29T12:00:00.000Z", now)).toBe(false);
    expect(isInFeed("2026-12-28T09:00:00.000Z", now)).toBe(false);
  });

  it("hides a post with an unreadable date", () => {
    expect(isInFeed("not a date", now)).toBe(false);
  });
});
