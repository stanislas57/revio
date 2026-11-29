/**
 * Reads the text of a transcript ("relevé de notes", "bulletin") or of a subjects and coefficients sheet
 * and proposes subjects, coefficients and grades. Plain rules, no AI, no network: the result is only a
 * PROPOSAL that the user checks and corrects before anything is saved (see import-review.tsx).
 * Names are compared with Revio's repertoire of subjects (subject-catalog.ts): a known name gets its full
 * spelling ("HIST-GEO" -> "Histoire-géographie"), an unknown one is kept with a note.
 */
import { fixDigits } from "./ocr-lines";
import { findSubject, subjectKey } from "./subject-catalog";

export type ParsedGrade = { value: number; maxValue: number };

export type ParsedSubject = {
  name: string;
  /** null when the document does not give one. */
  coefficient: number | null;
  semester: string | null;
  grades: ParsedGrade[];
  /** Why the line deserves a second look (shown next to it). */
  notes: string[];
};

export type ParsedDocument = { subjects: ParsedSubject[]; warnings: string[] };

export const MAX_SUBJECTS = 40;

export const MAX_GRADES_PER_SUBJECT = 20;

const NUMBER = String.raw`\d+(?:[.,]\d+)?`;
const toNumber = (s: string) => Number(s.replace(",", "."));

/** First words (accents and case ignored) that mark a line as not being a subject. */
const NOT_A_SUBJECT = [
  "moyenne generale",
  "moyenne de la classe",
  "moyenne classe",
  "moyenne",
  "moy",
  "total",
  "rang",
  "classement",
  "appreciation",
  "absence",
  "retard",
  "date",
  "nom",
  "prenom",
  "classe",
  "annee",
  "bulletin",
  "releve",
  "college",
  "lycee",
  "universite",
  "ecole",
  "etablissement",
  "page",
  "signature",
  "observation",
  "avis",
  "decision",
  "mention",
  "credits",
  "ects",
  "matiere",
  "matieres",
  "discipline",
  "disciplines",
  "intitule",
  "unite",
  "coefficient",
  "coef",
  "note",
  "notes",
  "semestre",
  "trimestre",
];

/** Words that never appear in a subject name: they mark a malus, a skill grid, a comment, the header of a page. */
const NOISE_WORDS =
  /\b(malus|bonus|pole|competences?|appreciations?|observations?|moyenne|rang|total|credits?|ects|absences?|retards?|eleves?|classe|trimestres?|semestres?|bulletin|releve|conseil|avis|decision|resultats?|etablissement|signature|date|page)\b/;

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function isNotASubject(name: string): boolean {
  const f = fold(name).trim();
  return NOT_A_SUBJECT.some((w) => f === w || f.startsWith(`${w} `));
}

/**
 * The words that give a coefficient: « coef », « coeff. », « coefficient », and the ways an OCR misreads them
 * (« Coet », « Cocf », « Coel »).
 */
const COEF_WORD = String.raw`(?:coef{1,2}(?:icients?)?|co[eé]f{1,2}|coet|cocf|coel|c[oœ]ef)`;

/** Course codes of a BUT or a university sheet: « R1.01 », « SAÉ1.01 », « SAE 2.03 », « UE 1.1 ». */
const CODE = String.raw`(?:R|SA[EÉ]|UE)\s?\d[\d.\-]*[A-Za-z]?`;
const LEADING_CODE = new RegExp(String.raw`^${CODE}\s*[:\-–—]?\s+`, "i");
const ANY_CODE = new RegExp(String.raw`(?<![A-Za-zÀ-ÿ0-9])${CODE}(?![A-Za-zÀ-ÿ])`, "gi");
/** A line that starts with the code of an UE: it groups subjects, it is not one of them. */
const UE_LINE = /^\s*UE\s?\d/i;

/** How a lecture is given, written after the name: « Microéconomie CM+TD », « Chimie TP ». */
const TEACHING_FORM = /(?:\s+(?:CM|TD|TP|ED|CC|CT)(?:\s*[+/&]\s*(?:CM|TD|TP|ED|CC|CT))*)+$/;

function cleanName(raw: string): string {
  return raw
    .replace(/[|;:\t]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—•*·.\d)]+(?=[A-Za-zÀ-ÿ])/, "") // list bullets and numbering
    .replace(/[\s\-–—•*·.,(/]+$/, "")
    .replace(TEACHING_FORM, "")
    .trim();
}

/**
 * A heading line only: « Semestre 3 », « Trimestre 2 - 2025/2026 », « S2 ». A subject whose name ends with a level
 * (« Anglais S3 16 2 ») is not a heading.
 */
function semesterOf(line: string): string | null {
  const m = fold(line)
    .trim()
    .match(/^(semestre|trimestre|sem\.?|s|t)\s*([0-9]{1,2})(?:\s*[:\-–—/(].*)?$/);
  if (!m || /\d[.,]\d/.test(line)) return null;
  const word = m[1] === "trimestre" || m[1] === "t" ? "Trimestre" : "Semestre";
  return `${word} ${m[2]}`;
}

type Columns = { name: number; coef: number; grade: number; max: number | null };

/** CSV / spreadsheet export with a header row: the columns are found by their titles. */
function detectColumns(cells: string[]): Columns | null {
  const find = (re: RegExp) => cells.findIndex((c) => re.test(fold(c)));
  const name = find(/^(matiere|discipline|intitule|ue|enseignement|cours|libelle|module|ressource|element)/);
  const coef = find(/^(coef|coefficient|coeff)/);
  const grade = find(/^(note|moyenne|resultat|moy)/);
  if (name < 0 || (coef < 0 && grade < 0)) return null;
  const max = find(/^(bareme|sur)$/);
  return { name, coef, grade, max: max < 0 ? null : max };
}

/** Splits a delimited line; a quoted cell may hold the delimiter (« "14,5" » in a comma-separated file). */
function splitDelimited(line: string, sep: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i]!;
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === sep && !quoted) {
      cells.push(cell.trim());
      cell = "";
    } else cell += c;
  }
  cells.push(cell.trim());
  return cells;
}

const SEPARATORS = [";", "\t", "|", ","] as const;

/** The separator of a header row of titles (« Matière,Coef,Moyenne »), whatever the separator is. */
function headerOf(line: string): { sep: string; columns: Columns } | null {
  for (const sep of SEPARATORS) {
    if (!line.includes(sep)) continue;
    const columns = detectColumns(splitDelimited(line, sep));
    if (columns) return { sep, columns };
  }
  return null;
}

/** A line of a table without a header row: three cells or more, separated by ; tab or |. */
function splitCells(line: string): string[] | null {
  for (const sep of [";", "\t", "|"]) {
    if (line.split(sep).length >= 3) return splitDelimited(line, sep);
  }
  return null;
}

function readCell(cell: string | undefined): { value: number; max: number | null } | null {
  if (!cell) return null;
  const m = cell.trim().match(new RegExp(`^(${NUMBER})(?:\\s*/\\s*(${NUMBER}))?$`));
  if (!m?.[1]) return null;
  return { value: toNumber(m[1]), max: m[2] ? toNumber(m[2]) : null };
}

/** The kinds of columns a header written as plain text can name, in the order they come. */
type Kind = "coef" | "student" | "class" | "min" | "max" | "rank" | "credits";

/**
 * The header of a table read from a PDF or a photo, where the columns are only spaces apart:
 * « Matières  Moy. élève  Moy. classe  Mini  Maxi », « Matière  Coef.  Moyenne  Rang ». It gives the order of the
 * numbers on the lines under it, so that nothing has to be guessed. null when the line is not such a header.
 */
function headerKinds(line: string): Kind[] | null {
  if (/\d/.test(line)) return null;
  const f = fold(line);
  const kinds: Kind[] = [];
  const re =
    /(coef\w*)|(moy\w*\.?\s*(?:de\s*la\s*)?classe|\bclasse\b)|(moy\w*\.?\s*(?:de\s*l['’ ]?\s*)?(?:eleve|el\b)|\bmoy\w*|\bnote\b|\bresultat)|(\bmini?\b|\bmin\b)|(\bmaxi?\b|\bmax\b)|(\brang\b|\bclassement\b)|(\bects\b|\bcredits?\b)/g;
  const order: Kind[] = ["coef", "class", "student", "min", "max", "rank", "credits"];
  for (const m of f.matchAll(re)) {
    const kind = order[[1, 2, 3, 4, 5, 6, 7].findIndex((g) => m[g] !== undefined)];
    if (kind) kinds.push(kind);
  }
  const first = f.trim().split(/\s+/)[0] ?? "";
  const startsLikeATable = /^(matieres?|disciplines?|intitule|enseignements?|modules?|cours|ue)$/.test(first);
  if (
    kinds.length >= 2 &&
    (startsLikeATable || kinds.includes("student")) &&
    kinds.some((k) => k === "student" || k === "coef")
  )
    return kinds;
  return null;
}

type Read = Omit<ParsedSubject, "semester"> & {
  /** What says the line is a subject whatever its name: a coefficient written out, or a column of a table. */
  structured: boolean;
};

/** The level of a language or a course written after its name: « Anglais LV1 », « Comptabilité générale 2 ». */
const LEVEL_DIGIT = /(?<=\S)\s+([1-9])$/;

/** One free-text line: « Mathématiques  coef 4  14,5 / 20 », « Anglais (coef. 2) 12.5 », « Histoire 3 15 ». */
function parseLine(line: string, kinds: Kind[] | null): Read | null {
  // Letters an OCR reads in place of digits (« 1O,5 », « LVI »), fixed only inside what is clearly a number or a level.
  let rest = line
    .split(/(\s+)/)
    .map((t) => fixDigits(t))
    .join("")
    .replace(/\bLV ?[Il|]\b/g, "LV1")
    .replace(LEADING_CODE, "")
    .replace(ANY_CODE, " ");
  const notes: string[] = [];

  // The coefficient, written out: « coef 4 », « Coef. : 4,5 », « (x3) », « ×2 », « 3x », « C.3 ». Taken first: in
  // « coef 4 ECTS 5 » the 4 is not a number of credits.
  let coefficient: number | null = null;
  let structured = false;
  const coefMatch =
    rest.match(new RegExp(`\\b${COEF_WORD}\\.?\\s*[:=]?\\s*(${NUMBER})`, "i")) ??
    rest.match(new RegExp(`\\(?\\s*(?<![A-Za-zÀ-ÿ0-9])[x×]\\s?(${NUMBER})\\s*\\)?`, "i")) ??
    rest.match(new RegExp(`(?<![\\d.,/])(${NUMBER})\\s?[x×](?![A-Za-zÀ-ÿ0-9])`, "i")) ??
    rest.match(new RegExp(`(?<![A-Za-zÀ-ÿ0-9])C\\.\\s?(${NUMBER})`));
  if (coefMatch?.[1]) {
    coefficient = toNumber(coefMatch[1]);
    rest = rest.replace(coefMatch[0], " ");
    structured = true;
  }

  // Things that look like numbers but are not grades: dates, hours, ECTS, credits, percentages, rank (3e, 2/30).
  rest = rest
    .replace(/\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/g, " ")
    .replace(/\b\d{1,2}\s*h\s*\d{0,2}\b/gi, " ")
    .replace(new RegExp(`(?:ects|cr[ée]dits?)\\s*[:=]?\\s*${NUMBER}`, "gi"), " ")
    .replace(new RegExp(`${NUMBER}\\s*(?:ects|cr[ée]dits?|%|h\\b|heures?)`, "gi"), " ")
    .replace(/\b\d+\s*(?:e|er|ème|eme)\b/gi, " ");

  // The name is what comes before the first number.
  // The digit of a language level ("Anglais LV1") belongs to the name.
  const firstDigit = rest.search(/(?<!\b(?:LV|S) ?)\d/i);
  let name = cleanName(firstDigit < 0 ? rest : rest.slice(0, firstDigit));
  if (name.replace(/[^A-Za-zÀ-ÿ]/g, "").length < 3 || name.length > 80 || isNotASubject(name)) return null;
  const numbersPart = firstDigit < 0 ? "" : rest.slice(firstDigit);

  const found = [...numbersPart.matchAll(new RegExp(`(${NUMBER})(?:\\s*/\\s*(${NUMBER}))?`, "g"))].map(
    (m) => ({
      value: toNumber(m[1] ?? "0"),
      max: m[2] ? toNumber(m[2]) : null,
    }),
  );
  if (found.length === 0 && coefficient === null) return null;

  if (kinds) {
    // The header of the table gives the order of the numbers: nothing to guess.
    structured = true;
    const at = (k: Kind) => kinds.indexOf(k);
    const coefAt = at("coef");
    if (coefAt >= 0 && found[coefAt] && found[coefAt]!.max === null) coefficient ??= found[coefAt]!.value;
    const studentAt = at("student");
    const g = studentAt >= 0 ? found[studentAt] : undefined;
    const grades: ParsedGrade[] = [];
    if (g) {
      const maxValue = g.max ?? 20;
      if (maxValue > 0 && maxValue <= 1000 && g.value <= maxValue) grades.push({ value: g.value, maxValue });
    }
    return { name, coefficient, grades, notes, structured };
  }

  // « Comptabilité générale 2  9,5  Coef. 3 »: with the coefficient written out, a small whole number right after
  // the name and followed by more numbers is the level of the course, not a grade.
  const level = found[0];
  if (
    coefficient !== null &&
    found.length >= 2 &&
    level &&
    level.max === null &&
    Number.isInteger(level.value) &&
    level.value >= 1 &&
    level.value <= 9 &&
    !LEVEL_DIGIT.test(name)
  ) {
    name = `${name} ${level.value}`;
    found.shift();
  }

  // Without the word "coef", "Histoire 3 15" is read as coefficient 3, grade 15 (a guess, said so). Only with two
  // numbers and a small whole first one: on a report card « Histoire 12 11,5 » is the pupil's average, then the
  // class's, and the first number is a grade.
  if (coefficient === null && found.length === 2) {
    const first = found[0];
    const second = found[1];
    if (
      first &&
      second &&
      first.max === null &&
      Number.isInteger(first.value) &&
      first.value >= 1 &&
      first.value <= 8
    ) {
      coefficient = first.value;
      found.shift();
      notes.push("Coefficient deviné d'après la position du nombre : à vérifier.");
    }
  }

  const grades: ParsedGrade[] = [];
  for (const f of found) {
    const maxValue = f.max ?? 20;
    if (maxValue <= 0 || maxValue > 1000 || f.value > maxValue) continue;
    grades.push({ value: f.value, maxValue });
  }
  if (grades.length > 1) {
    notes.push(
      "Plusieurs nombres sur la ligne (moyenne de la classe, note la plus haute…) : seul le premier est repris comme note.",
    );
    grades.length = 1;
  }
  if (grades.length === 0 && coefficient === null) return null;
  return { name, coefficient, grades, notes, structured };
}

/** An unknown name is proposed only when it looks like a name and the line is a table row or gives a coefficient. */
function plausibleUnknown(name: string): boolean {
  const letters = name.replace(/[^A-Za-zÀ-ÿ]/g, "").length;
  const words = name.split(/\s+/).length;
  return (
    letters >= 4 &&
    name.length <= 60 &&
    words <= 7 &&
    letters / name.replace(/\s/g, "").length >= 0.8 &&
    !NOISE_WORDS.test(fold(name))
  );
}

/**
 * The PDF of a table, read by an OCR or an extractor, may put the name on one line and its numbers on the next ones:
 * « Mathématiques / 4 / 14,5 ». A line with a name of the repertoire and nothing else takes the lines of numbers
 * that follow.
 */
function mergeColumns(lines: string[]): string[] {
  const out: string[] = [];
  const numeric = (l: string) => /^[\d\s.,/]+$/.test(l) && /\d/.test(l);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (!/\d/.test(line) && line.length <= 60 && findSubject(cleanName(line))) {
      const parts = [line];
      while (parts.length < 5 && lines[i + 1] !== undefined && numeric(lines[i + 1]!)) {
        parts.push(lines[++i]!);
      }
      out.push(parts.join(" "));
    } else out.push(line);
  }
  return out;
}

/** Parses the text of a document. Subjects with the same name are merged. */
export function parseAcademicText(text: string): ParsedDocument {
  const warnings: string[] = [];
  const subjects: ParsedSubject[] = [];
  const byName = new Map<string, ParsedSubject>();
  let semester: string | null = null;
  let columns: Columns | null = null;
  let sep: string | null = null;
  let kinds: Kind[] | null = null;
  let ignored = 0;
  let units = 0;

  // A name of Revio's repertoire is proposed whatever the line is. An unknown name is proposed (with a note) only if
  // the line is structured (a coefficient written out, a column of a table): a document, above all a photo read by the
  // OCR, holds many lines with numbers that are not subjects.
  const add = (read: Read) => {
    const match = findSubject(read.name);
    if (!match && !(read.structured && plausibleUnknown(read.name))) {
      ignored++;
      return;
    }
    const s = {
      ...read,
      name: match ? match.name : read.name,
      notes: match
        ? match.renamed
          ? [...read.notes, `Nom complété d'après le répertoire (lu « ${read.name} »).`]
          : read.notes
        : [...read.notes, "Nom absent du répertoire de Revio : vérifie qu'il est exact."],
    };
    const key = subjectKey(s.name);
    const existing = byName.get(key);
    if (existing) {
      existing.grades.push(...s.grades);
      existing.coefficient ??= s.coefficient;
      return;
    }
    const subject: ParsedSubject = {
      name: s.name,
      coefficient: s.coefficient,
      grades: s.grades,
      notes: s.notes,
      semester,
    };
    byName.set(key, subject);
    subjects.push(subject);
  };

  const lines = mergeColumns(
    text
      .replace(/^﻿/, "")
      .replace(/\r/g, "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean),
  );
  for (const line of lines) {
    const sem = semesterOf(line);
    if (sem) {
      semester = sem;
      continue;
    }
    const header = headerOf(line);
    if (header) {
      columns = header.columns;
      sep = header.sep;
      kinds = null;
      continue;
    }
    const free = headerKinds(line);
    if (free) {
      kinds = free;
      columns = null;
      sep = null;
      continue;
    }
    if (UE_LINE.test(line)) {
      units++;
      continue;
    }
    const cells = columns && sep && line.includes(sep) ? splitDelimited(line, sep) : splitCells(line);
    if (cells) {
      if (columns) {
        const name = cleanName((cells[columns.name] ?? "").replace(LEADING_CODE, "").replace(ANY_CODE, " "));
        if (name.replace(/[^A-Za-zÀ-ÿ]/g, "").length >= 3 && !isNotASubject(name)) {
          const coef = columns.coef >= 0 ? readCell(cells[columns.coef]) : null;
          const g = columns.grade >= 0 ? readCell(cells[columns.grade]) : null;
          const maxCell = columns.max !== null ? readCell(cells[columns.max]) : null;
          const maxValue = g?.max ?? maxCell?.value ?? 20;
          add({
            name,
            coefficient: coef?.value ?? null,
            grades: g && g.value <= maxValue && maxValue > 0 ? [{ value: g.value, maxValue }] : [],
            notes: [],
            structured: true,
          });
          continue;
        }
      }
    }
    const parsed = parseLine(line, kinds);
    if (parsed) add(parsed);
  }

  if (subjects.length > MAX_SUBJECTS) {
    warnings.push(`Seules les ${MAX_SUBJECTS} premières matières sont proposées.`);
    subjects.length = MAX_SUBJECTS;
  }
  for (const s of subjects) {
    if (s.grades.length > MAX_GRADES_PER_SUBJECT) s.grades.length = MAX_GRADES_PER_SUBJECT;
    s.coefficient =
      s.coefficient !== null && s.coefficient >= 0 && s.coefficient <= 100 ? s.coefficient : null;
  }
  if (subjects.length === 0) {
    warnings.push("Aucune matière n'a été reconnue dans ce document.");
  }
  if (units > 0) {
    warnings.push(
      `${units} ligne${units > 1 ? "s" : ""} d'unité d'enseignement (UE) ignorée${units > 1 ? "s" : ""} : une UE regroupe des matières, elle n'est pas une matière.`,
    );
  }
  if (ignored > 0) {
    warnings.push(
      `${ignored} ligne${ignored > 1 ? "s" : ""} ignorée${ignored > 1 ? "s" : ""} : nom absent du répertoire des matières de Revio et sans coefficient. Si c'est une matière, ajoute-la à la main.`,
    );
  }
  return { subjects, warnings };
}
