#!/usr/bin/env node
// Builds the migration that completes `schools` with two more French open datasets:
//   - Onisep "Idéo-Structures d'enseignement supérieur" (ODbL): CFA, IUT, faculties, private schools, campuses…
//   - Parcoursup course map, MESR (Licence Ouverte Etalab 2.0): establishments Onisep does not list.
// The rows already loaded are read from the first data migration, so no database is needed.
// Usage: node scripts/build-schools-extension-migration.mjs <onisep.json> <parcoursup.json> <out.sql>
// See docs/SCHOOLS.md for the download commands.
import { readFileSync, writeFileSync } from "node:fs";

const [onisepPath, parcoursupPath, outPath] = process.argv.slice(2);
if (!onisepPath || !parcoursupPath || !outPath) {
  console.error(
    "Usage: node scripts/build-schools-extension-migration.mjs <onisep.json> <parcoursup.json> <out.sql>",
  );
  process.exit(1);
}
const BASE = new URL("../supabase/migrations/20261126110100_schools_data.sql", import.meta.url);

/** Same normalisation as the app (src/modules/profile/domain/schools.ts) and the first data migration. */
const normalize = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const clean = (v) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
const truncate = (s, max) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
const sql = (v) => (v === null || v === "" ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const words = (s) => new Set(normalize(s).split(" "));
const overlap = (a, b) => [...words(a)].filter((w) => words(b).has(w)).length;
const validId = (id) => /^[A-Za-z0-9]{3,20}$/.test(id);
const nameCityKey = (name, city) => `${normalize(name)}|${normalize(city)}`;

// --- rows already in the database --------------------------------------------------------------
const base = new Map();
for (const line of readFileSync(BASE, "utf8").split("\n")) {
  if (!line.startsWith("('")) continue;
  const tokens = [...line.matchAll(/'((?:[^']|'')*)'|\b(null|true|false)\b/g)].map((m) =>
    m[1] !== undefined ? m[1].replace(/''/g, "'") : m[2],
  );
  if (tokens.length !== 8) throw new Error(`Unreadable row: ${line.slice(0, 80)}`);
  const [id, name, , , city, , , search] = tokens;
  base.set(id, { id, name, city: city === "null" ? "" : city, search, aliases: [] });
}

// A few higher-education rows carry two UAI codes ("A;B"). The app only accepts letters and digits, so
// they could be found but never saved: each one keeps its first code.
const byUai = new Map();
const renamed = [];
for (const row of base.values()) {
  const codes = row.id.split(";");
  for (const code of codes) byUai.set(code, row);
  if (codes.length > 1) {
    const next = codes.find((c) => validId(c) && !base.has(c));
    if (!next) throw new Error(`No free code for ${row.id}`);
    renamed.push([row.id, next]);
  }
}

// --- Onisep --------------------------------------------------------------------------------------
const kindOf = (type) => {
  if (type === "lycée professionnel") return "lycee_pro";
  if (type.startsWith("lycée") || type === "établissement régional d'enseignement adapté") return "lycee";
  if (
    [
      "université",
      "unité de formation et de recherche",
      "institut universitaire de technologie",
      "institut national supérieur du professorat et de l'éducation",
    ].includes(type)
  )
    return "universite";
  return "ecole";
};

const added = new Map();
const known = new Set([...base.values()].map((r) => nameCityKey(r.name, r.city)));
const takenUai = new Set(byUai.keys());
const onisepRows = JSON.parse(readFileSync(onisepPath, "utf8"))
  .map((r) => ({
    uai: clean(r.code_uai).toUpperCase(),
    onisepId: /ENS\.(\d+)/.exec(r.url_et_id_onisep ?? "")?.[1] ?? "",
    type: clean(r.type_detablissement),
    name: clean(r.nom),
    sigle: clean(r.sigle),
    status: clean(r.statut),
    city: clean(r.commune),
    postalCode: clean(String(r.cp ?? "")),
    department: clean(r.departement).replace(/^\w+ - /, ""),
  }))
  .filter((r) => r.name)
  .sort((a, b) => Number(a.onisepId) - Number(b.onisepId));

// An Onisep entry that is an already loaded establishment only adds search words to it: for each loaded
// row, that is the entry with the same code whose name is the closest.
const sameAsBase = new Set();
for (const row of base.values()) {
  const candidates = onisepRows.filter((r) => byUai.get(r.uai) === row);
  if (candidates.length === 0) continue;
  const best = candidates.reduce((a, b) => (overlap(b.name, row.name) > overlap(a.name, row.name) ? b : a));
  if (candidates.length === 1 || overlap(best.name, row.name) > 0) {
    sameAsBase.add(best);
    row.aliases.push(best.name, best.sigle, best.postalCode);
  }
}

for (const r of onisepRows) {
  if (sameAsBase.has(r)) continue;
  const key = nameCityKey(r.name, r.city);
  if (known.has(key)) continue;
  // The UAI code is the id when it is free; other structures sharing it (faculties, sites) get the Onisep number.
  const id = validId(r.uai) && !takenUai.has(r.uai) ? r.uai : `ONI${r.onisepId}`;
  if (!validId(id) || (id.startsWith("ONI") && !r.onisepId) || added.has(id)) {
    throw new Error(`No usable id for ${r.name}`);
  }
  known.add(key);
  if (r.uai) takenUai.add(r.uai);
  added.set(id, {
    id,
    name: truncate(r.name, 200),
    kind: kindOf(r.type),
    isPublic: r.status === "public" ? true : r.status.startsWith("privé") ? false : null,
    city: r.city,
    postalCode: r.postalCode,
    department: r.department,
    aliases: [r.sigle],
  });
}

// --- Parcoursup: only the establishments found nowhere else --------------------------------------
const parcoursup = new Map();
for (const r of JSON.parse(readFileSync(parcoursupPath, "utf8"))) {
  const uai = clean(r.etab_uai).toUpperCase();
  const name = clean(r.etab_nom).replace(/\s*\((\d{2,3}|2[AB])\)$/, "");
  if (!validId(uai) || !name) continue;
  if (!parcoursup.has(uai)) parcoursup.set(uai, { names: new Set(), row: r });
  parcoursup.get(uai).names.add(name);
}
let fromParcoursup = 0;
for (const [uai, { names, row }] of [...parcoursup].sort(([a], [b]) => a.localeCompare(b))) {
  if (takenUai.has(uai)) continue;
  const sorted = [...names].sort((a, b) => a.length - b.length || a.localeCompare(b));
  const [name, ...others] = sorted;
  const city = clean(row.commune);
  if (known.has(nameCityKey(name, city))) continue;
  known.add(nameCityKey(name, city));
  const lycee = /^lyc[ée]e/i.test(name);
  added.set(uai, {
    id: uai,
    name: truncate(name, 200),
    kind: lycee
      ? /^lyc[ée]e professionnel/i.test(name)
        ? "lycee_pro"
        : "lycee"
      : /^(universit|iut\b|i\.u\.t)/i.test(name)
        ? "universite"
        : "ecole",
    isPublic: clean(row.tc) === "Publics" ? true : clean(row.tc).startsWith("Privés") ? false : null,
    city,
    postalCode: "",
    department: clean(row.departement),
    aliases: others,
  });
  fromParcoursup++;
}

// --- SQL -------------------------------------------------------------------------------------------
/** Adds the words of each part that the search text does not already contain. */
const extend = (search, parts) => {
  const seen = new Set(search.split(" "));
  const extra = [];
  for (const word of normalize(parts.join(" ")).split(" ")) {
    if (word && !seen.has(word)) {
      seen.add(word);
      extra.push(word);
    }
  }
  return [search, ...extra].join(" ");
};

const list = [...added.values()].sort((a, b) => a.id.localeCompare(b.id));
const values = list.map((r) => {
  const own = normalize([r.name, r.city, r.postalCode, r.department].join(" "));
  const search = extend(own, r.aliases);
  const isPublic = r.isPublic === null ? "null" : String(r.isPublic);
  return `(${sql(r.id)}, ${sql(r.name)}, ${sql(r.kind)}, ${isPublic}, ${sql(r.city)}, ${sql(r.postalCode)}, ${sql(r.department)}, ${sql(search)})`;
});
const newIds = new Map(renamed);
const searchUpdates = [...base.values()]
  .map((r) => [newIds.get(r.id) ?? r.id, extend(r.search, r.aliases), r.search])
  .filter(([, next, previous]) => next !== previous)
  .map(([id, next]) => `(${sql(id)}, ${sql(next)})`);

const out = [
  "-- Generated by scripts/build-schools-extension-migration.mjs. Do not edit by hand.",
  "-- Sources:",
  "--  * Onisep, Idéo-Structures d'enseignement supérieur, under the Open Database License (ODbL);",
  "--  * Cartographie des formations Parcoursup 2026, Ministère de l'Enseignement supérieur (Licence Ouverte 2.0).",
  `-- ${list.length} establishments added (${fromParcoursup} from Parcoursup only), ${searchUpdates.length} search texts completed.`,
  "",
  "-- 1. Two-code ids ('A;B') become single codes, so that these establishments can be saved.",
];
for (const [from, to] of renamed) {
  out.push(
    `insert into public.schools select ${sql(to)}, name, kind, is_public, city, postal_code, department, search from public.schools where id = ${sql(from)};`,
    `update public.user_education set school_id = ${sql(to)} where school_id = ${sql(from)};`,
    `delete from public.schools where id = ${sql(from)};`,
  );
}
out.push("", "-- 2. New establishments.");
for (let i = 0; i < values.length; i += 500) {
  out.push(
    "insert into public.schools (id, name, kind, is_public, city, postal_code, department, search) values",
    values.slice(i, i + 500).join(",\n"),
    "on conflict (id) do nothing;",
    "",
  );
}
out.push("-- 3. Acronyms, other names and postal codes of the establishments already loaded.");
for (let i = 0; i < searchUpdates.length; i += 500) {
  out.push(
    "update public.schools as s set search = v.search from (values",
    searchUpdates.slice(i, i + 500).join(",\n"),
    ") as v(id, search) where s.id = v.id;",
    "",
  );
}
out.push(
  `-- 4. Ranking, needed with this many establishments: names starting with the query, then whole words
-- (so that an acronym is not buried under words that merely contain it), then the shortest names
-- (an establishment before its faculties and sites). Same signature, so the grants are kept.
create or replace function public.search_schools(
  p_query text,
  p_kind text default null,
  p_limit integer default 20
)
returns setof public.schools
language sql
stable
set search_path = ''
as $$
  select s.*
  from public.schools s
  where (p_kind is null or s.kind = p_kind)
    and (
      select bool_and(s.search like '%' || replace(replace(replace(w, '\\', '\\\\'), '%', '\\%'), '_', '\\_') || '%')
      from unnest(regexp_split_to_array(trim(p_query), '\\s+')) as w
    )
  order by
    (s.search like trim(p_query) || ' %') desc,
    (
      select bool_and(strpos(' ' || s.search || ' ', ' ' || w || ' ') > 0)
      from unnest(regexp_split_to_array(trim(p_query), '\\s+')) as w
    ) desc,
    char_length(s.name),
    s.name,
    s.id
  limit least(greatest(coalesce(p_limit, 20), 1), 30);
$$;
`,
);
writeFileSync(outPath, out.join("\n"));

const counts = {};
for (const r of list) counts[r.kind] = (counts[r.kind] ?? 0) + 1;
console.log({
  loaded: base.size,
  added: list.length,
  total: base.size + list.length,
  fromParcoursup,
  renamed: renamed.length,
  searchUpdates: searchUpdates.length,
  counts,
});
