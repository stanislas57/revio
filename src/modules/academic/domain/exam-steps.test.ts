import { describe, expect, it } from "vitest";
import {
  canContinue,
  canGoBack,
  examReady,
  givenAnswers,
  LAST_STEP,
  stepAnswered,
  STEP_TITLES,
} from "./exam-steps";

const none = { kind: null, subjectName: null, dayLabel: null };
const full = { kind: "DS", subjectName: "Maths", dayLabel: "Mardi 8 décembre" };

describe("exam steps", () => {
  it("asks four questions in order: kind, subject, day, hour", () => {
    expect(STEP_TITLES).toEqual(["Quel examen ?", "Quelle matière ?", "Quel jour ?", "Quelle heure ?"]);
    expect(LAST_STEP).toBe(3);
  });

  it("needs a kind and a day; the subject and the hour are optional", () => {
    expect(stepAnswered(0, none)).toBe(false);
    expect(stepAnswered(0, { ...none, kind: "Oral" })).toBe(true);
    expect(stepAnswered(1, none)).toBe(true);
    expect(stepAnswered(2, none)).toBe(false);
    expect(stepAnswered(2, { ...none, dayLabel: "Lundi 7 décembre" })).toBe(true);
    expect(stepAnswered(3, none)).toBe(true);
  });

  it("shows « Continuer » only on an answered question before the last one", () => {
    expect(canContinue(0, none)).toBe(false);
    expect(canContinue(0, full)).toBe(true);
    expect(canContinue(1, none)).toBe(true);
    expect(canContinue(2, { ...full, dayLabel: null })).toBe(false);
    expect(canContinue(3, full)).toBe(false);
  });

  it("shows « Retour » from the second question on", () => {
    expect(canGoBack(0)).toBe(false);
    expect([1, 2, 3].every(canGoBack)).toBe(true);
  });

  it("gives back the answers above the current question, to go back to them", () => {
    expect(givenAnswers(0, full)).toEqual([]);
    expect(givenAnswers(2, full)).toEqual([
      { index: 0, title: "Quel examen ?", answer: "DS" },
      { index: 1, title: "Quelle matière ?", answer: "Maths" },
    ]);
    expect(givenAnswers(3, full).map((a) => a.answer)).toEqual(["DS", "Maths", "Mardi 8 décembre"]);
    // No subject is an answer too; a day not chosen yet is not shown.
    expect(givenAnswers(3, { kind: "Oral", subjectName: null, dayLabel: null }).map((a) => a.answer)).toEqual(
      ["Oral", "Sans matière"],
    );
  });

  it("lets the exam be added once a kind and a day are chosen", () => {
    expect(examReady(none)).toBe(false);
    expect(examReady({ ...none, kind: "DS" })).toBe(false);
    expect(examReady({ ...none, kind: "DS", dayLabel: "Mardi 8 décembre" })).toBe(true);
  });
});
