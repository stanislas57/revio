import { describe, expect, it } from "vitest";
import { AWAY_MIN_SECONDS, awayMessage, awaySeconds, formatAway } from "./engaged";

describe("awaySeconds", () => {
  it("is the whole seconds between leaving and coming back", () => {
    expect(awaySeconds(1_000, 81_900)).toBe(80);
  });
  it("is never negative (a clock that went back)", () => {
    expect(awaySeconds(5_000, 1_000)).toBe(0);
  });
});

describe("formatAway", () => {
  it("writes seconds, minutes and hours the short way", () => {
    expect(formatAway(45)).toBe("45 s");
    expect(formatAway(80)).toBe("1 min 20");
    expect(formatAway(720)).toBe("12 min");
    expect(formatAway(3900)).toBe("1 h 05");
  });
});

describe("awayMessage", () => {
  it("says nothing for a glance away", () => {
    expect(awayMessage(AWAY_MIN_SECONDS - 1)).toBeNull();
    expect(awayMessage(0)).toBeNull();
  });
  it("says how long, kindly, from the threshold", () => {
    expect(awayMessage(AWAY_MIN_SECONDS)).toBe(
      "Tu as quitté Revio pendant 5 s. Reviens vite, ta séance continue !",
    );
    expect(awayMessage(80)).toContain("1 min 20");
  });
  it("never talks about losing XP: leaving is not a penalty", () => {
    expect(awayMessage(600)).not.toMatch(/perd|XP/i);
  });
});
