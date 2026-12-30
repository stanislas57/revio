import { describe, expect, it } from "vitest";
import { isLive, isOnScreen, LOCKED_GRACE_MS } from "./live";

const start = Date.parse("2026-12-30T18:00:00Z");
const row = (over: Partial<Parameters<typeof isLive>[0]> = {}) => ({
  last_heartbeat_at: "2026-12-30T18:01:00Z",
  started_at: "2026-12-30T18:00:00Z",
  paused_at: null,
  paused_seconds: 0,
  planned_minutes: 25,
  ...over,
});

describe("isLive", () => {
  it("keeps a planned session live with the phone locked, until its planned end and the grace", () => {
    expect(isLive(row(), start + 20 * 60_000)).toBe(true);
    expect(isLive(row(), start + 25 * 60_000 + LOCKED_GRACE_MS)).toBe(true);
    expect(isLive(row(), start + 25 * 60_000 + LOCKED_GRACE_MS + 1000)).toBe(false);
  });
  it("counts the pauses taken before in the planned end", () => {
    expect(isLive(row({ paused_seconds: 600 }), start + 34 * 60_000)).toBe(true);
  });
  it("needs a recent heartbeat for a free session or a paused one", () => {
    expect(isLive(row({ planned_minutes: null }), start + 10 * 60_000)).toBe(false);
    expect(isLive(row({ planned_minutes: null }), start + 3 * 60_000)).toBe(true);
    expect(isLive(row({ paused_at: "2026-12-30T18:01:00Z" }), start + 10 * 60_000)).toBe(false);
  });
});

describe("isOnScreen", () => {
  it("is the 3-minute heartbeat window", () => {
    expect(isOnScreen(row(), start + 4 * 60_000)).toBe(true);
    expect(isOnScreen(row(), start + 4 * 60_000 + 1000)).toBe(false);
  });
});
