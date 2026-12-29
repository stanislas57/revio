import { describe, expect, it } from "vitest";
import type { AdviceSubject } from "./advice";
import { eveningMinutes, EVENING_LENGTHS, planEvening, rankPriorities } from "./tonight";

const TODAY = "2026-12-29";
const subj = (
  id: string,
  average: number | null,
  target: number,
  score: number,
  examOn: string | null = null,
) => ({ id, name: id, average, target, score, examOn }) satisfies AdviceSubject;

const maths = subj("Maths", 9, 12, 3, "2026-12-30");
const histoire = subj("Histoire", 11, 12, 1);
const anglais = subj("Anglais", 14, 12, 0);

describe("priorities (D-118)", () => {
  const ranked = rankPriorities([anglais, histoire, maths], TODAY);

  it("puts the exam of tomorrow first, then what is missing, then what is fine", () => {
    expect(ranked.map((p) => [p.name, p.level])).toEqual([
      ["Maths", "urgent"],
      ["Histoire", "soon"],
      ["Anglais", "ok"],
    ]);
    expect(ranked[0]!.examInDays).toBe(1);
  });

  it("fills the gauge against the heaviest subject", () => {
    expect(ranked[0]!.urgency).toBe(1);
    expect(ranked[1]!.urgency).toBeGreaterThan(0.1);
    expect(ranked[1]!.urgency).toBeLessThan(1);
    expect(ranked[2]!.urgency).toBeLessThan(ranked[1]!.urgency);
  });

  it("forgets an exam already past, and calls a subject without grades « bientôt »", () => {
    const past = rankPriorities([subj("SVT", 15, 12, 0, "2026-12-01"), subj("Physique", null, 12, 0)], TODAY);
    expect(past.find((p) => p.name === "SVT")).toMatchObject({ level: "ok", examInDays: null });
    expect(past.find((p) => p.name === "Physique")!.level).toBe("soon");
  });
});

describe("the evening organised by Revio (D-118)", () => {
  const ranked = rankPriorities([anglais, histoire, maths], TODAY);

  it("has the length asked, for every length", () => {
    for (const length of EVENING_LENGTHS) expect(eveningMinutes(planEvening(ranked, length))).toBe(length);
  });

  it("starts with the most urgent, pauses, switches subject, and ends with a recap of the first", () => {
    const blocks = planEvening(ranked, 55);
    expect(blocks.map((b) => (b.kind === "pause" ? "pause" : `${b.subjectName} ${b.minutes}`))).toEqual([
      "Maths 25",
      "pause",
      "Histoire 20",
      "Maths 5",
    ]);
    expect(blocks[0]!.what).toContain("Examen demain");
    expect(blocks[3]!.what).toContain("Récap flash");
  });

  it("never puts two pauses in a row, nor starts or ends with one", () => {
    for (const length of EVENING_LENGTHS) {
      const kinds = planEvening(ranked, length).map((b) => b.kind);
      expect(kinds[0]).toBe("study");
      expect(kinds.at(-1)).toBe("study");
      expect(kinds.join(",")).not.toContain("pause,pause");
    }
  });

  it("works with one subject, and with none (free revision)", () => {
    const one = planEvening(rankPriorities([maths], TODAY), 55);
    expect(
      one.filter((b) => b.kind === "study").every((b) => b.kind === "study" && b.subjectName === "Maths"),
    ).toBe(true);
    const none = planEvening([], 30);
    expect(none.every((b) => b.kind === "study" && b.subjectId === null)).toBe(true);
  });
});
