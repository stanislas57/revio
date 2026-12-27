import { describe, expect, it } from "vitest";
import type { Tree } from "./forest";
import { nextRare, rareStatus, treeForPlan, weekDays, weekGarden, weekGoalMinutes } from "./garden";

const tree = (day: string, minutes: number): Tree => ({
  sessionId: `${day}-${minutes}`,
  day,
  minutes,
  size: minutes >= 45 ? "big" : minutes >= 25 ? "tree" : "sprout",
  species: "oak",
  subjectName: null,
});

describe("weekDays", () => {
  it("runs from Monday to Sunday", () => {
    // 27/12/2026 is a Sunday.
    expect(weekDays("2026-12-27")).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
    ]);
    expect(weekDays("2026-12-21")[0]).toBe("2026-12-21");
    expect(weekDays("2027-01-01")[0]).toBe("2026-12-28");
  });
});

describe("weekGarden", () => {
  it("groups this week's trees by day and adds up the minutes", () => {
    const g = weekGarden(
      [tree("2026-12-23", 30), tree("2026-12-23", 50), tree("2026-12-20", 60), tree("2026-12-24", 12)],
      "2026-12-24",
    );
    expect(g.trees).toBe(3);
    expect(g.minutes).toBe(92);
    expect(g.days[2]).toMatchObject({ day: "2026-12-23", minutes: 80, isToday: false, isFuture: false });
    expect(g.days[3]!.isToday).toBe(true);
    expect(g.days[4]!.isFuture).toBe(true);
  });
});

describe("nextRare", () => {
  it("points to the next streak length", () => {
    expect(nextRare(0)).toMatchObject({ species: "cherry", daysLeft: 3 });
    expect(nextRare(3)).toMatchObject({ species: "maple", daysLeft: 4 });
    expect(nextRare(20)).toMatchObject({ species: "sequoia", daysLeft: 1, name: "Séquoia" });
    expect(nextRare(21)).toBeNull();
  });
});

describe("treeForPlan", () => {
  it("gives the tree a completed session grows", () => {
    expect(treeForPlan(25)).toBe("tree");
    expect(treeForPlan(45)).toBe("big");
    expect(treeForPlan(90)).toBe("big");
    expect(treeForPlan(null)).toBeNull();
  });
});

describe("weekGoalMinutes", () => {
  it("is the daily goal seven times", () => {
    expect(weekGoalMinutes(30)).toBe(210);
    expect(weekGoalMinutes(-5)).toBe(0);
  });
});

describe("rareStatus", () => {
  it("counts the rare trees planted and the days still missing", () => {
    const cherry = { ...tree("2026-12-20", 30), species: "cherry" as const };
    const r = rareStatus([cherry, tree("2026-12-21", 30)], 5);
    expect(r.map((x) => [x.species, x.planted, x.daysLeft])).toEqual([
      ["cherry", 1, 0],
      ["maple", 0, 2],
      ["sequoia", 0, 16],
    ]);
  });
});
