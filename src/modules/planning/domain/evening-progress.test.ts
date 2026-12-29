import { describe, expect, it } from "vitest";
import { currentFor, EVENING_TTL_MS, nextStep, type EveningProgress } from "./evening-progress";
import type { EveningBlock } from "./tonight";

const study = (name: string, minutes: number): EveningBlock => ({
  kind: "study",
  subjectId: name,
  subjectName: name,
  minutes,
  what: "",
});
const blocks: EveningBlock[] = [
  study("Maths", 25),
  { kind: "pause", minutes: 5, what: "Pause" },
  study("Histoire", 20),
  study("Maths", 5),
];
const at = (step: number): EveningProgress => ({ blocks, step, sessionId: "s1", startedAt: 1000 });

describe("the next step of an organised evening (D-118)", () => {
  it("has a pause before the next block when the plan says so", () => {
    expect(nextStep(at(0))).toMatchObject({ kind: "pause", minutes: 5, then: { index: 2 } });
  });
  it("goes straight to the next block otherwise, and ends after the last", () => {
    expect(nextStep(at(2))).toMatchObject({ kind: "study", index: 3 });
    expect(nextStep(at(3))).toEqual({ kind: "done" });
  });
  it("only shows on the summary of its own session, and is forgotten after 4 hours", () => {
    expect(currentFor(at(0), "s1", 2000)).not.toBeNull();
    expect(currentFor(at(0), "other", 2000)).toBeNull();
    expect(currentFor(at(0), "s1", 1000 + EVENING_TTL_MS + 1)).toBeNull();
    expect(currentFor("garbage", "s1", 2000)).toBeNull();
  });
});
