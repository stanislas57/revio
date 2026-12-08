import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CHALLENGE_ANSWER_HOURS,
  CHALLENGE_DAYS,
  challengeBars,
  challengeOutcome,
  endsInLabel,
  outcomeText,
} from "./group-challenges";

describe("challengeOutcome", () => {
  it("compares the averages per member", () => {
    expect(challengeOutcome(45, 30)).toBe("win");
    expect(challengeOutcome(10, 30)).toBe("lose");
    expect(challengeOutcome(0, 0)).toBe("tie");
  });
});

describe("endsInLabel", () => {
  const now = Date.parse("2026-12-08T12:00:00Z");
  it("counts days, then hours, then less than an hour", () => {
    expect(endsInLabel("2026-12-15T12:00:00Z", now)).toBe("Fin dans 7 j");
    expect(endsInLabel("2026-12-09T13:00:00Z", now)).toBe("Fin dans 2 j");
    expect(endsInLabel("2026-12-08T17:30:00Z", now)).toBe("Fin dans 5 h");
    expect(endsInLabel("2026-12-08T12:20:00Z", now)).toBe("Fin dans moins d'une heure");
    expect(endsInLabel("2026-12-08T11:00:00Z", now)).toBe("Fin dans moins d'une heure");
  });
});

describe("challengeBars", () => {
  it("fills the leader's bar and gives the other its share", () => {
    expect(challengeBars(60, 30)).toEqual([100, 50]);
    expect(challengeBars(0, 20)).toEqual([0, 100]);
    expect(challengeBars(0, 0)).toEqual([0, 0]);
  });
});

describe("outcomeText", () => {
  it("speaks of the lead while running and of the winner once over", () => {
    expect(outcomeText("win", false)).toBe("Votre groupe mène");
    expect(outcomeText("win", true)).toBe("Votre groupe a gagné le défi !");
    expect(outcomeText("tie", true)).toBe("Égalité !");
    expect(outcomeText("lose", true)).not.toMatch(/perdu/);
  });
});

describe("the database uses the same durations", () => {
  it("7 days to play, 48 hours to answer", () => {
    const sql = readFileSync(
      join(process.cwd(), "supabase/migrations/20261208120000_group_challenges.sql"),
      "utf8",
    );
    expect(sql).toContain(`interval '${CHALLENGE_DAYS} days'`);
    expect(sql).toContain(`interval '${CHALLENGE_ANSWER_HOURS} hours'`);
  });
});
