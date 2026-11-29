// Builds src/modules/academic/domain/subject-catalog.json, the list of subjects used to recognise subject names in an
// imported transcript. Sources and commands: docs/SUBJECTS.md.
// Usage: node scripts/build-subject-catalog.mjs <BCN folder> <BUT annexes folder>
//    or: node scripts/build-subject-catalog.mjs --curated-only   (adds Revio's own list to the catalog already built,
//        without the BCN and BUT sources: additive, nothing is removed. Run the full build to remove entries.)
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { extractText, getDocumentProxy } from "unpdf";

const [bcnDir, butDir] = process.argv.slice(2);
const curatedOnly = bcnDir === "--curated-only";
if (!curatedOnly && (!bcnDir || !butDir)) {
  console.error(
    "Usage: node scripts/build-subject-catalog.mjs <BCN folder> <BUT annexes folder> | --curated-only",
  );
  process.exit(1);
}

const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Same key as subjectKey() in subject-catalog.ts: accents, case, punctuation and little words ignored. */
const SMALL_WORDS = new Set(["de", "des", "du", "d", "la", "le", "les", "l", "et", "a", "au", "aux", "en"]);
const key = (s) =>
  fold(s)
    .replace(/œ/g, "oe")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w && !SMALL_WORDS.has(w))
    .join(" ");
const hasAccent = (s) => /[À-ÿœ]/.test(s);

function csv(file) {
  const [head, ...lines] = readFileSync(join(bcnDir, file), "utf8").replace(/^﻿/, "").split(/\r?\n/);
  const cols = head.split(";");
  return lines.filter(Boolean).map((l) => Object.fromEntries(l.split(";").map((v, i) => [cols[i], v])));
}

/** entries: key -> { name, aliases:Set, sources:Set } */
const entries = new Map();
const raw = []; // [name, aliases[], source]

if (!curatedOnly) {
  // 1. BCN, subjects of secondary education (collège, lycée général, technologique, professionnel, BTS, agricole).
  const NOT_SUBJECTS = /sans objet|non defini|non specifi|a definir|en attente|^divers$|^autres?$/;
  for (const r of csv("n_matiere.csv")) {
    if (r.date_fermeture || NOT_SUBJECTS.test(fold(r.libelle_70 || r.libelle_long))) continue;
    raw.push([r.libelle_70 || r.libelle_long, [r.libelle_long, r.libelle_court], "BCN"]);
  }
  for (const r of csv("n_langue_vivante.csv")) {
    if (!r.date_fermeture)
      raw.push([r.libelle_70 || r.libelle_long, [r.libelle_long, r.libelle_court], "BCN"]);
  }
  // 2. BCN, disciplinary sectors of universities (SISE).
  for (const r of csv("n_secteur_disciplinaire_sise.csv")) {
    const n = r.libelle_secteur_disciplinaire.replace(/\s*\([A-Z.]+\)\s*/g, " ").trim();
    if (r.date_fermeture || /^(PLURI|SANS OBJET|INTERDISC|En attente)/i.test(n)) continue;
    raw.push([n === "S.T.A.P.S." ? "STAPS" : n, [], "BCN"]);
  }

  // 3. Programmes nationaux du BUT (2022): titles of "Ressource" and "SAÉ".
  const TRUNCATED = /(?:[-–:,(/]|\b(?:de|des|du|d|la|le|les|l|et|à|au|aux|en|pour|dans|sur|par|ou))$/i;
  for (const f of readdirSync(butDir).filter((f) => f.endsWith(".pdf"))) {
    const pdf = await getDocumentProxy(new Uint8Array(readFileSync(join(butDir, f))));
    const { text } = await extractText(pdf, { mergePages: true });
    for (const m of text.matchAll(
      /(?:Ressource|SAÉ|SAE)\s+(?:R|SAÉ ?|SAE ?)?\d\.[A-Z0-9.]{2,8}\s*:\s*([^\n]{3,140})/g,
    )) {
      const n = m[1]
        .replace(/(?:\s*\.){2,}.*$/, "") // table of contents dots and page number
        .replace(/\s+\d+\s*\.?$/, "")
        .replace(/\s*:\s*Niveau.*$/i, "")
        .replace(/’/g, "'")
        .replace(/\s+/g, " ")
        .replace(/[\s.]+$/, "")
        .trim();
      if (n.length < 3 || n.length > 120) continue;
      // "Management d'activités : Management opérationnel" is two subject names.
      for (const part of n.split(/\s+:\s+/)) {
        if (part.length >= 3 && !TRUNCATED.test(part)) raw.push([part.replace(/\s+\d+$/, ""), [], "BUT"]);
      }
    }
  }
}

// 4. Revio's own list (abbreviations, prépas, DCG/DSCG, IFSI, santé, licences).
const curated = JSON.parse(readFileSync(new URL("./data/subjects-curated.json", import.meta.url), "utf8"));
for (const items of Object.values(curated.groups)) {
  for (const it of items) {
    const [name, ...aliases] = Array.isArray(it) ? it : [it];
    raw.push([name, aliases, "Revio"]);
  }
}

// Accents: BCN often writes "Mathematiques". Each word takes the accented spelling found in trusted sources
// (names that do carry accents), when that spelling is the most frequent one there.
const spellings = new Map();
for (const [name, , source] of raw) {
  if (!hasAccent(name) && source !== "Revio") continue;
  for (const w of name.toLowerCase().match(/[a-zà-ÿœ]{3,}/g) ?? []) {
    const k = fold(w);
    const counts = spellings.get(k) ?? new Map();
    counts.set(w, (counts.get(w) ?? 0) + 1);
    spellings.set(k, counts);
  }
}
const accentWord = (w) => {
  const counts = spellings.get(fold(w));
  if (!counts) return w;
  const best = [...counts].sort((a, b) => b[1] - a[1])[0][0];
  if (!hasAccent(best)) return w;
  return w[0] === w[0].toUpperCase() ? best[0].toUpperCase() + best.slice(1) : best;
};

function tidy(name) {
  let n = name.replace(/\s+/g, " ").replace(/’/g, "'").trim();
  const letters = n.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (letters === letters.toUpperCase() && letters.length > 5) n = n.toLowerCase(); // "SCIENCES JURIDIQUES"
  if (n === n.toLowerCase()) n = n[0].toUpperCase() + n.slice(1);
  n = n.replace(/[A-Za-zÀ-ÿœ]{3,}/g, accentWord);
  return n[0].toUpperCase() + n.slice(1);
}

if (curatedOnly) {
  // Start from the catalog already built: its rows are kept as they are, Revio's list is added to them.
  const built = JSON.parse(
    readFileSync(new URL("../src/modules/academic/domain/subject-catalog.json", import.meta.url), "utf8"),
  );
  for (const [name, sources, ...aliases] of built.subjects) {
    entries.set(key(name), { name, aliases: new Set(aliases), sources: new Set(sources.split(",")) });
  }
}

const SOURCE_ORDER = ["Revio", "BCN", "BUT"]; // the first source's spelling wins
raw.sort((a, b) => SOURCE_ORDER.indexOf(a[2]) - SOURCE_ORDER.indexOf(b[2]));
for (const [name, aliases, source] of raw) {
  const nice = tidy(name);
  if (nice.length > 80) continue; // longest subject name Revio stores
  const k = key(nice);
  if (k.replace(/ /g, "").length < 3) continue;
  const e = entries.get(k) ?? { name: nice, aliases: new Set(), sources: new Set() };
  if (source === "Revio") e.name = nice; // Revio's own spelling (accents, wording) wins over BCN's
  e.sources.add(source);
  for (const a of aliases) {
    const ak = key(a ?? "");
    if (ak.replace(/ /g, "").length >= 3 && ak !== k) e.aliases.add(ak);
  }
  entries.set(k, e);
}

const subjects = [...entries.values()]
  .sort((a, b) => a.name.localeCompare(b.name, "fr"))
  .map((e) => [e.name, [...e.sources].sort().join(","), ...[...e.aliases].sort()]);
const out = {
  about:
    "GENERATED by scripts/build-subject-catalog.mjs, do not edit by hand (docs/SUBJECTS.md). Each row: [name, sources, ...aliases]; aliases are already normalised keys.",
  subjects,
};
writeFileSync(
  new URL("../src/modules/academic/domain/subject-catalog.json", import.meta.url),
  JSON.stringify(out) + "\n",
);
const by = (s) => subjects.filter((x) => x[1].split(",").includes(s)).length;
console.log(`${subjects.length} subjects (BCN ${by("BCN")}, BUT ${by("BUT")}, Revio ${by("Revio")})`);
