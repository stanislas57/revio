import { describe, expect, it } from "vitest";
import { extractText, getDocumentProxy } from "unpdf";
import { parseAcademicText } from "./document-parser";
import { wordsToLines, type OcrWord } from "./ocr-lines";

/**
 * Transcripts as school software writes them, which the parser read wrongly: a whole grade taken for a coefficient,
 * course codes of a BUT, « x3 » coefficients, a comma-separated file with decimal commas, the numbers of a table on
 * lines of their own, an OCR's lookalike letters. Each case is a line or a document that FAILED before.
 */
const read = (text: string) =>
  parseAcademicText(text).subjects.map((s) => ({
    name: s.name,
    coef: s.coefficient,
    grade: s.grades[0]?.value ?? null,
  }));

describe("a report card from a school software (Pronote style)", () => {
  const card = [
    "Lycée Jean Moulin - Bulletin du 1er trimestre - Terminale 2",
    "DUPONT Léa  Classe : TG2",
    "Matières  Moy. élève  Moy. classe  Mini  Maxi  Appréciations",
    "MATHEMATIQUES  14,5  12,3  4,0  18,5  M. Martin  Bon trimestre.",
    "HISTOIRE-GEOGRAPHIE  12  11,5  6,0  17,0  Mme Durand  Peut mieux faire.",
    "ANGLAIS LV1  16  13,8  8  19  Mme Smith  Très bien.",
    "ESPAGNOL LV2  10  12,1  5  18  M. Garcia  Des efforts.",
    "ED.PHYSIQUE & SPORT.  15,5  14,0  9  19  M. Roux",
    "ENSEIGN.SCIENTIFIQUE  11,5  11,0  4  17",
    "SPECIALITE NSI  17  14,2  7  20",
    "PHILOSOPHIE  9  10,5  3  17  Mme Blanc",
    "Moyenne générale  13,2  11,9",
  ].join("\n");

  it("takes the pupil's average, never the class average, even when it is a whole number", () => {
    expect(read(card)).toEqual([
      { name: "Mathématiques", coef: null, grade: 14.5 },
      { name: "Histoire-géographie", coef: null, grade: 12 },
      { name: "Anglais LV1", coef: null, grade: 16 },
      { name: "Espagnol LV2", coef: null, grade: 10 },
      { name: "Éducation physique et sportive", coef: null, grade: 15.5 },
      { name: "Enseignement scientifique", coef: null, grade: 11.5 },
      { name: "Spécialité Numérique et sciences informatiques", coef: null, grade: 17 },
      { name: "Philosophie", coef: null, grade: 9 },
    ]);
  });

  it("never reads the grade of a subject as its coefficient (« Histoire 12 » was coefficient 12)", () => {
    for (const s of parseAcademicText(card).subjects) expect(s.coefficient).toBeNull();
  });
});

describe("a table whose header names the columns", () => {
  it("uses the header's order: the coefficient is certain, nothing is guessed", () => {
    const { subjects } = parseAcademicText(
      [
        "Matière  Coef.  Moyenne  Rang",
        "Mathématiques  4  14,5  3/30",
        "Français  4  12  10/30",
        "Histoire-Géographie  3  10  20/30",
        "SVT  2  16  1/30",
      ].join("\n"),
    );
    expect(subjects.map((s) => [s.name, s.coefficient, s.grades[0]?.value])).toEqual([
      ["Mathématiques", 4, 14.5],
      ["Français", 4, 12],
      ["Histoire-géographie", 3, 10],
      ["Sciences de la vie et de la Terre", 2, 16],
    ]);
    expect(subjects.flatMap((s) => s.notes.filter((n) => /deviné|Plusieurs/.test(n)))).toEqual([]);
  });

  it("reads the same table when the extractor puts each cell of a PDF on a line with the others", async () => {
    // A one-page PDF where every cell is a text object at its own position: what a school's export looks like.
    const rows = [
      ["Matiere", "Coef", "Moy. eleve", "Moy. classe"],
      ["MATHEMATIQUES", "4", "14,5", "12,3"],
      ["HISTOIRE-GEOGRAPHIE", "3", "12", "11,5"],
      ["PHILOSOPHIE", "4", "9", "10,5"],
    ];
    const xs = [50, 250, 320, 420];
    const stream = rows
      .flatMap((cells, r) => cells.map((c, i) => `BT /F1 10 Tf ${xs[i]} ${780 - r * 20} Td (${c}) Tj ET`))
      .join("\n");
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ];
    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [];
    objects.forEach((o, i) => {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    const doc = await getDocumentProxy(new Uint8Array(Buffer.from(pdf, "latin1")));
    const { text } = await extractText(doc, { mergePages: true });
    expect(read(text)).toEqual([
      { name: "Mathématiques", coef: 4, grade: 14.5 },
      { name: "Histoire-géographie", coef: 3, grade: 12 },
      { name: "Philosophie", coef: 4, grade: 9 },
    ]);
  });

  it("reads a name and its numbers when they are on separate lines (columns read one after the other)", () => {
    expect(
      read(["Mathématiques", "4", "14,5", "Français", "4", "12", "Anglais", "2", "16"].join("\n")),
    ).toEqual([
      { name: "Mathématiques", coef: 4, grade: 14.5 },
      { name: "Français", coef: 4, grade: 12 },
      { name: "Anglais", coef: 2, grade: 16 },
    ]);
  });
});

describe("the ways a coefficient is written", () => {
  it.each([
    ["Mathématiques Coef. : 4,0 14,5", 4, 14.5],
    ["Français (x3) 12", 3, 12],
    ["Anglais coeff.2  16", 2, 16],
    ["SVT Coef 2.5 : 13", 2.5, 13],
    ["Physique-Chimie C.3 11", 3, 11],
    ["Philosophie coefficient 4 12,5/20", 4, 12.5],
    ["Histoire-Géographie ×2 15", 2, 15],
    ["Technologie Coefficient: 1 14", 1, 14],
    ["Histoire-Géo 3x 11", 3, 11],
    ["Espagnol LV2 Coet 2  10  12,1", 2, 10], // « Coef » misread by an OCR
  ])("%s", (line, coef, grade) => {
    const [s] = read(line);
    expect([s?.coef, s?.grade]).toEqual([coef, grade]);
  });

  it("does not take « coef 4 ECTS 5 » for 4 credits", () => {
    expect(read("Microéconomie CM+TD  11,5  coef 4  ECTS 5")).toEqual([
      { name: "Microéconomie", coef: 4, grade: 11.5 },
    ]);
  });

  it("only guesses a coefficient from two numbers, the first a small whole number", () => {
    expect(read("Histoire-Géographie 3 15")).toEqual([{ name: "Histoire-géographie", coef: 3, grade: 15 }]);
    // On a report card the first number is the pupil's grade, even whole: 12 is not a coefficient.
    expect(read("Histoire-Géographie 12 11,5")).toEqual([
      { name: "Histoire-géographie", coef: null, grade: 12 },
    ]);
  });
});

describe("a BUT or university transcript", () => {
  it("ignores the UE line, reads resources and SAÉ by their name without the code", () => {
    const doc = parseAcademicText(
      [
        "UE 1.1 Réaliser un développement d'application  Moyenne 12,45  Coef 12  ECTS 10  Rang 12/45",
        "R1.01 Initiation au développement  14,20  Coef 20",
        "R1.02 Développement d'interfaces web  11,00  Coef 20",
        "SAÉ1.01 Implémentation d'un besoin client  15,00  Coef 40",
        "Communication professionnelle R1.09  13,00  Coef 8",
      ].join("\n"),
    );
    expect(doc.subjects.map((s) => [s.name, s.coefficient, s.grades[0]?.value])).toEqual([
      ["Initiation au développement", 20, 14.2],
      ["Développement d'interfaces web", 20, 11],
      ["Implémentation d'un besoin client", 40, 15],
      ["Communication professionnelle", 8, 13],
    ]);
    expect(doc.warnings.join(" ")).toMatch(/1 ligne d'unité d'enseignement \(UE\) ignorée/);
  });

  it("drops CM / TD / TP after a name, keeps a level, and keeps « Anglais S3 16 2 » out of the headings", () => {
    const { subjects } = parseAcademicText(
      [
        "Semestre 3",
        "Microéconomie CM+TD  11,5  coef 4  ECTS 5",
        "Droit constitutionnel (coef 3)  12/20",
        "Statistiques descriptives  14,75  3  5 crédits",
        "Anglais S3  16  2",
        "Comptabilité générale 2  9,5  Coef. 3",
      ].join("\n"),
    );
    expect(subjects.map((s) => [s.name, s.semester])).toEqual([
      ["Microéconomie", "Semestre 3"],
      ["Droit constitutionnel", "Semestre 3"],
      ["Statistiques descriptives", "Semestre 3"],
      ["Anglais S3", "Semestre 3"],
      ["Comptabilité générale 2", "Semestre 3"],
    ]);
    // The level « 2 » of the course is in its name, the grade is 9,5 and the coefficient 3.
    const last = subjects.at(-1);
    expect([last?.coefficient, last?.grades[0]?.value]).toEqual([3, 9.5]);
  });

  it("is a heading only when the line is only that", () => {
    expect(read("Semestre 2\nDroit coef 2 11").map((s) => s.name)).toEqual(["Droit"]);
    expect(parseAcademicText("Semestre 2 - 2025/2026\nDroit coef 2 11").subjects[0]?.semester).toBe(
      "Semestre 2",
    );
  });
});

describe("a CSV or a spreadsheet", () => {
  it("reads a comma-separated file whose decimals are dots, or quoted decimal commas", () => {
    expect(
      read("Matiere,Coef,Moyenne\nMathematiques,4,14.5\nHistoire-Geo,3,12\nPhysique chimie,3,10.5"),
    ).toEqual([
      { name: "Mathématiques", coef: 4, grade: 14.5 },
      { name: "Histoire-géographie", coef: 3, grade: 12 },
      { name: "Physique-chimie", coef: 3, grade: 10.5 },
    ]);
    expect(read('Matière,Coef,Note\nMathématiques,4,"14,5"\nFrançais,4,"12,25"')).toEqual([
      { name: "Mathématiques", coef: 4, grade: 14.5 },
      { name: "Français", coef: 4, grade: 12.25 },
    ]);
  });

  it("reads a semicolon file with a BOM and a tab-separated paste from a spreadsheet", () => {
    expect(read("﻿Matière;Coefficient;Note;Barème\nMathématiques;4;14,5;20\nPhilosophie;3;9,5;20")).toEqual([
      { name: "Mathématiques", coef: 4, grade: 14.5 },
      { name: "Philosophie", coef: 3, grade: 9.5 },
    ]);
    expect(read("Matière\tCoef\tNote\nAnglais\t2\t16\nEspagnol LV2\t2\t11")).toEqual([
      { name: "Anglais", coef: 2, grade: 16 },
      { name: "Espagnol LV2", coef: 2, grade: 11 },
    ]);
  });
});

describe("what an OCR makes of a photographed report card", () => {
  it("fixes letters read in place of digits: « 1O,5 », « LVI »", () => {
    expect(read("HISTOIRE GEOGRAPHIE   1O,5   11,2\nANGLAIS LVI   16   13,8")).toEqual([
      { name: "Histoire-géographie", coef: null, grade: 10.5 },
      { name: "Anglais LV1", coef: null, grade: 16 },
    ]);
  });

  it("keeps the line of a subject together even when the OCR found the words column by column", () => {
    const w = (text: string, x: number, y: number): OcrWord => ({
      text,
      confidence: 90,
      x0: x,
      y0: y,
      x1: x + 60,
      y1: y + 20,
    });
    const text = wordsToLines([
      w("MATHEMATIQUES", 10, 100),
      w("HISTOIRE-GEOGRAPHIE", 10, 140),
      w("LVI", 200, 180),
      w("ANGLAIS", 10, 180),
      w("14,5", 400, 102),
      w("1O", 400, 142),
      w("16", 400, 181),
    ]);
    expect(read(text)).toEqual([
      { name: "Mathématiques", coef: null, grade: 14.5 },
      { name: "Histoire-géographie", coef: null, grade: 10 },
      { name: "Anglais LV1", coef: null, grade: 16 },
    ]);
  });
});

describe("a name the repertoire does not know", () => {
  it("is proposed, with a note, when the line gives a coefficient (the repertoire helps, it does not filter)", () => {
    const [s] = parseAcademicText("Cartographie numérique appliquée  coef 3  13,5").subjects;
    expect([s?.name, s?.coefficient, s?.grades[0]?.value]).toEqual([
      "Cartographie numérique appliquée",
      3,
      13.5,
    ]);
    expect(s?.notes.join(" ")).toMatch(/absent du répertoire/);
  });

  it("is proposed from a table row whose header gives a coefficient", () => {
    expect(read("Matière;Coef;Note\nCartographie numérique;3;13,5").map((s) => s.name)).toEqual([
      "Cartographie numérique",
    ]);
  });

  it("is left out when nothing says it is a subject, or when it is a malus, a skill or a comment", () => {
    const doc = parseAcademicText(
      [
        "Cartographie numérique 13,5",
        "Malus absentéisme coef 1 0,5",
        "Compétences transversales coef 2 12",
        "Appréciation générale coef 1 14",
        "Pôle Ressource UE 3.1 12",
      ].join("\n"),
    );
    expect(doc.subjects).toEqual([]);
  });
});
