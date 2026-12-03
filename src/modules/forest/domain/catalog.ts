/**
 * The forest catalogue (D-69). Prices are a Revio convention and are decided by the database (`public.forest_price`);
 * this copy only serves the display, and a test keeps it in step with the SQL. Pure: usable from client components and
 * from the server. The species are cosmetic: they differ by their look and their price, not by what they pay.
 */

export const SPECIES_IDS = [
  "fir",
  "birch",
  "oak",
  "maple",
  "cherry",
  "parasol",
  "sequoia",
  "golden",
] as const;
export type SpeciesId = (typeof SPECIES_IDS)[number];

export type Species = {
  id: SpeciesId;
  name: string;
  /** « sapins », « arbres dorés »: for the text alternative of the scene. */
  plural: string;
  /** One short line, in French, for a 13 to 19 year old. */
  blurb: string;
  /** XP spent. */
  price: number;
};

/** In the order they are offered, cheapest first. */
export const SPECIES: readonly Species[] = [
  { id: "fir", name: "Sapin", plural: "sapins", blurb: "Vert toute l'année, même sous la neige.", price: 40 },
  {
    id: "birch",
    name: "Bouleau",
    plural: "bouleaux",
    blurb: "Tronc blanc, feuilles qui tremblent.",
    price: 60,
  },
  { id: "oak", name: "Chêne", plural: "chênes", blurb: "Solide, avec ses glands.", price: 90 },
  { id: "maple", name: "Érable", plural: "érables", blurb: "Il rougit et perd ses feuilles.", price: 120 },
  {
    id: "cherry",
    name: "Cerisier",
    plural: "cerisiers",
    blurb: "Des fleurs roses plein les branches.",
    price: 150,
  },
  {
    id: "parasol",
    name: "Pin parasol",
    plural: "pins parasol",
    blurb: "Une ombrelle de verdure.",
    price: 200,
  },
  { id: "sequoia", name: "Séquoia", plural: "séquoias", blurb: "Le géant de la forêt.", price: 300 },
  { id: "golden", name: "Arbre doré", plural: "arbres dorés", blurb: "Rare : il brille.", price: 500 },
];

/** The clearing holds this many trees (5 × 5). Same figure as `forest_buy`. */
export const MAX_TREES = 25;

export function speciesById(id: string): Species | undefined {
  return SPECIES.find((s) => s.id === id);
}
