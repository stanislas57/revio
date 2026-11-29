import { describe, expect, it } from "vitest";
import { XP_RULES } from "@/modules/gamification/domain/xp";
import { requiredGrade } from "@/modules/academic/domain/simulator";
import {
  DEMO_FEED,
  DEMO_FRIENDS_LIVE,
  DEMO_LEVEL,
  DEMO_NEXT_EXAM,
  DEMO_NEXT_EXAM_SUBJECTS,
  DEMO_SESSION_XP,
  DEMO_TARGETS,
} from "./demo-data";

describe("landing demo data follows the real rules", () => {
  it("is Challenger at 4 280 XP, 64 % towards Expert, 720 XP missing", () => {
    expect(DEMO_LEVEL.current.name).toBe("Challenger");
    expect(DEMO_LEVEL.next?.name).toBe("Expert");
    expect(Math.floor(DEMO_LEVEL.progress * 100)).toBe(64);
    expect(DEMO_LEVEL.xpUntilNextLevel).toBe(720);
  });

  it("shows two reachable targets and one that a single test cannot reach", () => {
    const subjects = DEMO_NEXT_EXAM_SUBJECTS.map((s) => ({
      id: s.id,
      coefficient: s.coef,
      grades: [{ value: s.grade }],
    }));
    const results = DEMO_TARGETS.map((t) => requiredGrade(subjects, DEMO_NEXT_EXAM, t, "overall"));
    expect(results[0]).toMatchObject({ status: "reachable", requiredValue: 11.5 });
    expect(results[1]).toMatchObject({ status: "reachable", requiredValue: 17.5 });
    expect(results[2]?.status).toBe("impossible");
  });

  it("ends a 65-minute session with +115 XP (1 XP per minute + the daily goal bonus)", () => {
    expect(DEMO_SESSION_XP).toBe(65 + XP_RULES.dailyGoalBonus);
    expect(DEMO_SESSION_XP).toBe(115);
  });

  it("never carries a real e-mail, a link or a price", () => {
    const text = JSON.stringify([DEMO_FRIENDS_LIVE, DEMO_FEED]);
    expect(text).not.toMatch(/@|https?:|€/);
  });
});
