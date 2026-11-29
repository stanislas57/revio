/**
 * Repertoire of subjects (collège, lycée, voie professionnelle, BTS, BUT, licences, prépas, santé…) used to recognise
 * subject names in an imported document. Generated data: subject-catalog.json (docs/SUBJECTS.md). It helps the
 * reading; it never decides alone: a name missing from it is still proposed, with a note.
 */
import catalog from "./subject-catalog.json";

const SMALL_WORDS = new Set(["de", "des", "du", "d", "la", "le", "les", "l", "et", "a", "au", "aux", "en"]);

/** Comparison key: accents, case, punctuation and little words ignored ("Management des activités" = "MANAGEMENT D'ACTIVITES"). */
export function subjectKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w && !SMALL_WORDS.has(w))
    .join(" ");
}

type Row = [name: string, sources: string, ...aliases: string[]];

let byName: Map<string, string> | null = null;
let byAlias: Map<string, Set<string>> | null = null;
/** Names from Revio's own list: they win when an abbreviation ("EPS", "SVT") fits several official entries. */
let preferred: Set<string> | null = null;

function index() {
  if (byName && byAlias && preferred) return { byName, byAlias, preferred };
  byName = new Map();
  byAlias = new Map();
  preferred = new Set();
  for (const [name, sources, ...aliases] of catalog.subjects as Row[]) {
    byName.set(subjectKey(name), name);
    if (sources.split(",").includes("Revio")) preferred.add(name);
    for (const a of aliases) {
      const set = byAlias.get(a) ?? new Set<string>();
      set.add(name);
      byAlias.set(a, set);
    }
  }
  return { byName, byAlias, preferred };
}

export const SUBJECT_COUNT = catalog.subjects.length;

/** Written before the subject: "Spécialité NSI", "Option latin", "LV1 anglais". Kept in the name. */
const PREFIX = /^(?:(?:enseignement )?(?:de )?(?:specialite|spe|option|optionnel)|lv ?[1-3abc])\s+/i;

/** Letters only, accents and case ignored: what "the same spelling" means. */
const letters = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[^A-Za-z]/g, "")
    .toLowerCase();

/** Level or group written after the subject: "Anglais LV1", "Probabilités 2", "Espagnol LVB", "Physique S3". */
const SUFFIX = /^(?:lv ?[1-3abc]|[1-9]|1[0-2]|i{1,3}|iv|s[1-9]|groupe [a-z0-9]+|niveau [a-z0-9]+)$/;

/** « SPECIALITE » → « Spécialité », « option » → « Option », « lv2 » → « LV2 »: the prefix is written the same way everywhere. */
function canonicalPrefix(prefix: string): string {
  const word = prefix.trim();
  const f = word.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const lv = f.match(/^lv ?([1-3abc])$/);
  const canonical = lv
    ? `LV${lv[1]!.toUpperCase()}`
    : /specialite$|^spe$/.test(f)
      ? f.startsWith("enseignement")
        ? "Enseignement de spécialité"
        : "Spécialité"
      : /^option(nel)?$/.test(f)
        ? "Option"
        : word;
  return `${canonical} `;
}

export type SubjectMatch = {
  /** Name as the repertoire writes it, with the level the document gave ("Anglais LV1"). */
  name: string;
  /** The name differs from the document by more than accents, case or punctuation. */
  renamed: boolean;
};

/** Looks a subject name up in the repertoire. null: unknown (the name may still be a real subject). */
export function findSubject(raw: string): SubjectMatch | null {
  const text = raw.trim().replace(/\s+/g, " ");
  const prefix = text.normalize("NFD").replace(/[̀-ͯ]/g, "").match(PREFIX)?.[0];
  if (prefix && prefix.length < text.length) {
    const rest = findSubject(text.slice(prefix.length));
    if (rest) return { ...rest, name: `${canonicalPrefix(prefix)}${rest.name}` };
  }
  return findWithoutPrefix(text);
}

function findWithoutPrefix(raw: string): SubjectMatch | null {
  const { byName, byAlias, preferred } = index();
  const words = raw.split(" ");
  // The whole name first, then without a trailing level ("ANGLAIS LV1" -> "ANGLAIS" + " LV1").
  for (let cut = 0; cut <= Math.min(2, words.length - 1); cut++) {
    const suffixWords = words.slice(words.length - cut);
    const suffix = suffixWords.join(" ");
    if (cut > 0 && !SUFFIX.test(subjectKey(suffix))) break;
    const key = subjectKey(words.slice(0, words.length - cut).join(" "));
    if (!key) continue;
    const read = words.slice(0, words.length - cut).join(" ");
    const exact = byName.get(key);
    const aliases = [...(byAlias.get(key) ?? [])];
    const mine = aliases.filter((a) => preferred.has(a));
    // An abbreviation shared by several subjects is resolved only by Revio's own list; otherwise the
    // document's spelling is kept.
    const viaAlias = aliases.length === 1 ? aliases[0] : mine.length === 1 ? mine[0] : undefined;
    // An official entry named by its acronym ("SVT", "PPP") gives way to the spelled-out name.
    const acronym = exact !== undefined && /^[A-Z0-9]{2,6}$/.test(exact);
    const found = acronym && viaAlias !== undefined ? viaAlias : (exact ?? viaAlias);
    if (found === undefined) {
      if (aliases.length > 1) return { name: raw, renamed: false };
      continue;
    }
    // The repertoire's spelling replaces the document's only to add accents or expand an abbreviation; a
    // spelling with abbreviations ("Sc. & techn.") or other little words ("des"/"d'") is not better.
    const better = !/\.\S|\.\s/.test(found) && (found !== exact || letters(found) === letters(read));
    const base = better ? found : read;
    return { name: cut > 0 ? `${base} ${suffix}` : base, renamed: better && found !== exact };
  }
  return null;
}
