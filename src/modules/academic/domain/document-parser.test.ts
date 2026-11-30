import { describe, expect, it } from "vitest";
import catalog from "./subject-catalog.json";
import { parseAcademicText } from "./document-parser";

const names = (t: string) => parseAcademicText(t).subjects.map((s) => s.name);

describe("parseAcademicText", () => {
  it("reads 'coef' and a grade out of 20 on a line", () => {
    const { subjects } = parseAcademicText("Mathématiques coef 4  14,5 / 20");
    expect(subjects).toEqual([
      {
        name: "Mathématiques",
        coefficient: 4,
        semester: null,
        grades: [{ value: 14.5, maxValue: 20 }],
        notes: [],
      },
    ]);
  });

  it("reads '(coef. 2)' and keeps another scale", () => {
    const [s] = parseAcademicText("Anglais (coef. 2)  8/10").subjects;
    expect(s?.coefficient).toBe(2);
    expect(s?.grades).toEqual([{ value: 8, maxValue: 10 }]);
  });

  it("guesses a coefficient from 'Histoire 3 15' and says so", () => {
    const [s] = parseAcademicText("Histoire-Géographie 3 15").subjects;
    expect(s?.coefficient).toBe(3);
    expect(s?.grades).toEqual([{ value: 15, maxValue: 20 }]);
    expect(s?.notes.join(" ")).toMatch(/deviné/);
  });

  it("keeps only the first number when a bulletin line also shows the class average", () => {
    const [s] = parseAcademicText("Physique-Chimie coef 3 12,5 10,8 17").subjects;
    expect(s?.grades).toEqual([{ value: 12.5, maxValue: 20 }]);
    expect(s?.notes.join(" ")).toMatch(/seul le premier/);
  });

  it("ignores totals, averages, dates, rank and identity lines", () => {
    const text = [
      "Relevé de notes",
      "Nom : DUPONT Léa",
      "Année 2025-2026",
      "Moyenne générale 13,2",
      "Total 55",
      "Rang 3e / 30",
      "Édité le 12/01/2026",
      "Informatique coef 2 16",
    ].join("\n");
    expect(names(text)).toEqual(["Informatique"]);
  });

  it("does not take ECTS or credits for grades or coefficients", () => {
    const [s] = parseAcademicText("Algèbre linéaire  coefficient 3  5 ECTS").subjects;
    expect(s?.coefficient).toBe(3);
    expect(s?.grades).toEqual([]);
  });

  it("drops a grade above its scale", () => {
    const [s] = parseAcademicText("Chimie coef 2 25").subjects;
    expect(s?.coefficient).toBe(2);
    expect(s?.grades).toEqual([]);
  });

  it("tracks the semester heading", () => {
    const { subjects } = parseAcademicText("Semestre 2\nDroit coef 2 11\nTrimestre 3\nEconomie coef 1 9");
    expect(subjects.map((s) => s.semester)).toEqual(["Semestre 2", "Trimestre 3"]);
  });

  it("merges two lines of the same subject", () => {
    const { subjects } = parseAcademicText("Maths coef 4 12\nmaths 15");
    expect(subjects).toHaveLength(1);
    expect(subjects[0]?.grades).toHaveLength(2);
  });

  it("reads a CSV with a header row, in any column order", () => {
    const csv = "Coef;Matière;Note\n3;Philosophie;13,5\n2;Anglais;16";
    const { subjects } = parseAcademicText(csv);
    expect(subjects.map((s) => [s.name, s.coefficient, s.grades[0]?.value])).toEqual([
      ["Philosophie", 3, 13.5],
      ["Anglais", 2, 16],
    ]);
  });

  it("reads a sheet of subjects and coefficients without grades, abbreviations completed", () => {
    const { subjects } = parseAcademicText("Français coef 4\nMathématiques coef 5\nEPS coef 2");
    expect(subjects.map((s) => [s.name, s.coefficient, s.grades.length])).toEqual([
      ["Français", 4, 0],
      ["Mathématiques", 5, 0],
      ["Éducation physique et sportive", 2, 0],
    ]);
  });

  it("completes a report card's abbreviations from the repertoire and says so", () => {
    const { subjects } = parseAcademicText(
      "HIST-GEO coef 3 13,5\nANGLAIS LV1 coef 2 14\nMATHEMATIQUES coef 4 12",
    );
    expect(subjects.map((s) => s.name)).toEqual(["Histoire-géographie", "Anglais LV1", "Mathématiques"]);
    expect(subjects[0]?.notes.join(" ")).toMatch(/lu « HIST-GEO »/);
    expect(subjects[2]?.notes).toEqual([]);
  });

  it("proposes only subjects of the repertoire and says how many lines were left out", () => {
    // Lines with numbers that are not subjects, as an OCR reads them on a photo.
    const doc = parseAcademicText(
      "Mathématiques coef 4 14,5\nAtelier de cuisine moléculaire coef 1 15\nMalus absentéisme 0,5\nPôle Ressource UE 3.1 12\nAnglais 12",
    );
    expect(doc.subjects.map((s) => s.name)).toEqual(["Mathématiques", "Anglais"]);
    expect(doc.warnings).toEqual([
      "3 lignes ignorées : nom absent du répertoire des matières de Revio. Si c'est une matière, ajoute-la à la main.",
    ]);
  });

  it("recognises subject names misread by the OCR, and says what was read", () => {
    const doc = parseAcademicText(
      "Mathématiqves coef 4 14,5\nHistoire-géograpbie coef 3 12\nPhllosophie 11\nANGIAIS LV1 coef 2 16",
    );
    expect(doc.subjects.map((s) => s.name)).toEqual([
      "Mathématiques",
      "Histoire-géographie",
      "Philosophie",
      "Anglais LV1",
    ]);
    expect(doc.subjects[0]?.notes.join(" ")).toMatch(/lu « Mathématiqves »/);
  });

  it("does not turn OCR noise or a short unknown word into a subject", () => {
    const doc = parseAcademicText("Ixkq pmrz 12\nArtz 14\nLe ex lu 10\nMoyenne générale 12");
    expect(doc.subjects).toEqual([]);
  });

  it("says when no subject was found", () => {
    expect(parseAcademicText("Lorem ipsum 12\nDolor sit 14").warnings[0]).toBe(
      "Aucune matière n'a été reconnue dans ce document.",
    );
  });

  it("merges an abbreviation and the full name of the same subject", () => {
    const { subjects } = parseAcademicText("SVT 12\nSciences de la vie et de la Terre 16");
    expect(subjects).toHaveLength(1);
    expect(subjects[0]?.grades).toHaveLength(2);
  });

  it("warns when nothing can be read", () => {
    const r = parseAcademicText("Lorem ipsum 12/01/2026\n\n---");
    expect(r.subjects).toEqual([]);
    expect(r.warnings[0]).toMatch(/Aucune matière/);
  });

  it("caps the number of subjects and grades", () => {
    // 60 different subjects of the repertoire.
    const many = (catalog.subjects as string[][])
      .slice(500, 560)
      .map(([name]) => `${name} coef 1 10`)
      .join("\n");
    const r = parseAcademicText(many);
    expect(r.subjects.length).toBeLessThanOrEqual(40);
    expect(r.warnings.join(" ")).toMatch(/40/);
  });
});
