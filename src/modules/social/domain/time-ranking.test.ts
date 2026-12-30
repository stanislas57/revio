import { describe, expect, it } from "vitest";
import { rankByTime, timeRankingSince } from "./time-ranking";

const p = (id: string, name: string) => ({ id, name });

describe("rankByTime", () => {
  it("sums the minutes and ranks the participants, most time first", () => {
    const r = rankByTime(
      [
        { userId: "a", minutes: 25 },
        { userId: "b", minutes: 40 },
        { userId: "a", minutes: 30 },
        { userId: "x", minutes: 500 },
      ],
      [p("a", "Léa"), p("b", "Tom"), p("c", "Inès")],
      "a",
    );
    expect(r.map((e) => [e.rank, e.user.id, e.minutes, e.isMe])).toEqual([
      [1, "a", 55, true],
      [2, "b", 40, false],
      [3, "c", 0, false],
    ]);
  });
  it("keeps out who does not take part, and shares a rank on equal time", () => {
    const r = rankByTime(
      [
        { userId: "a", minutes: 20 },
        { userId: "b", minutes: 20 },
        { userId: "c", minutes: 5 },
      ],
      [p("b", "Tom"), p("a", "Léa"), p("c", "Inès")],
      "c",
    );
    expect(r.map((e) => [e.rank, e.user.name])).toEqual([
      [1, "Léa"],
      [1, "Tom"],
      [3, "Inès"],
    ]);
  });
});

describe("timeRankingSince", () => {
  it("is 7 days before now", () => {
    expect(timeRankingSince(new Date("2026-12-30T12:00:00Z"))).toBe("2026-12-23T12:00:00.000Z");
  });
});
