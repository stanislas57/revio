import { describe, expect, it } from "vitest";
import {
  edCredentialsSchema,
  edErrorMessage,
  edNumber,
  parseEdGrades,
  parseEdQuestion,
} from "./ecoledirecte";
import { planPronoteSync } from "./pronote";

const enc = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

describe("École Directe answers", () => {
  it("reads French numbers and refuses the rest", () => {
    expect(edNumber("12,5")).toBe(12.5);
    expect(edNumber(" 8 ")).toBe(8);
    expect(edNumber("Abs")).toBeNull();
    expect(edNumber("")).toBeNull();
    expect(edNumber("-3")).toBeNull();
  });
  it("decodes the security question and keeps the raw value to send back", () => {
    const q = parseEdQuestion({
      question: enc("Quelle est votre année de naissance ?"),
      propositions: [enc("2009"), enc("2010")],
    });
    expect(q).toEqual({
      question: "Quelle est votre année de naissance ?",
      choices: [
        { label: "2009", value: enc("2009") },
        { label: "2010", value: enc("2010") },
      ],
    });
    expect(parseEdQuestion({ question: "x" })).toBeNull();
  });
  it("checks the credentials", () => {
    expect(edCredentialsSchema.safeParse({ identifiant: " eleve ", motdepasse: "x" }).data?.identifiant).toBe(
      "eleve",
    );
    expect(edCredentialsSchema.safeParse({ identifiant: "", motdepasse: "x" }).success).toBe(false);
  });
  it("explains the known error codes", () => {
    expect(edErrorMessage(505)).toBe("Identifiant ou mot de passe incorrect.");
    expect(edErrorMessage(null)).toMatch(/a échoué/);
  });
});

describe("parseEdGrades + the sync rules", () => {
  const answer = {
    notes: [
      {
        id: 101,
        codeMatiere: "FRANC",
        libelleMatiere: "FRANCAIS",
        valeur: "14,5",
        noteSur: "20",
        coef: "2",
        date: "2026-11-12",
        devoir: "Dissertation",
      },
      {
        id: 102,
        codeMatiere: "FRANC",
        libelleMatiere: "FRANCAIS",
        valeur: "Abs",
        noteSur: "20",
        coef: "1",
        date: "2026-11-20",
        devoir: "Oral",
      },
      {
        id: 103,
        codeMatiere: "MATHS",
        libelleMatiere: "MATHEMATIQUES",
        valeur: "7",
        noteSur: "10",
        coef: "1",
        date: "2026-12-01",
        devoir: "",
        nonSignificatif: true,
      },
      {
        id: 104,
        codeMatiere: "MATHS",
        libelleMatiere: "MATHEMATIQUES",
        valeur: "16",
        noteSur: "20",
        coef: "1,5",
        date: "2026-12-03T00:00:00",
        devoir: "Contrôle",
      },
      { pasUneNote: true },
    ],
  };
  it("keeps the real grades and skips absent and « non significatif » ones", () => {
    const grades = parseEdGrades(answer);
    expect(grades).toHaveLength(4);
    const plan = planPronoteSync({
      subjects: [],
      grades: [],
      pronote: grades,
      complete: true,
      source: "ecoledirecte",
    });
    expect(plan.create.map((s) => s.name)).toEqual(["Français", "Mathématiques"]);
    expect(plan.upsert.map((g) => [g.externalId, g.value, g.maxValue, g.coefficient, g.gradedOn])).toEqual([
      ["ecoledirecte:grade:101", 14.5, 20, 2, "2026-11-12"],
      ["ecoledirecte:grade:104", 16, 20, 1.5, "2026-12-03"],
    ]);
    expect(plan.skipped).toBe(2);
  });
  it("reads nothing from an unexpected answer", () => {
    expect(parseEdGrades({})).toEqual([]);
    expect(parseEdGrades(null)).toEqual([]);
  });
});
