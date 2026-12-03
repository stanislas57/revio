/**
 * The village catalogue (D-65). Prices are a Revio convention and are decided by the database
 * (`public.village_price`); this copy only serves the display, and a test keeps it in step with the SQL.
 * Pure: usable from client components and from the server.
 */

export const BUILDING_IDS = ["cabin", "workshop", "library", "fountain"] as const;
export type BuildingId = (typeof BUILDING_IDS)[number];

export type Building = {
  id: BuildingId;
  name: string;
  /** One short line, in French, for a 13 to 19 year old. */
  blurb: string;
  /** XP spent. */
  price: number;
  /** Percent added to the duration XP of every finished session (D-67). Mirrors `village_bonus_pct` in SQL. */
  bonusPct: number;
};

/** In the order they are offered: the first costs about one session, the last about a week. */
export const BUILDINGS: readonly Building[] = [
  { id: "cabin", name: "Cabane", blurb: "Ton premier toit.", price: 90, bonusPct: 3 },
  { id: "workshop", name: "Atelier", blurb: "Là où tu bricoles tes idées.", price: 150, bonusPct: 5 },
  { id: "library", name: "Bibliothèque", blurb: "Tes fiches, bien rangées.", price: 250, bonusPct: 7 },
  { id: "fountain", name: "Fontaine", blurb: "Une pause au calme.", price: 400, bonusPct: 10 },
];

export function buildingById(id: string): Building | undefined {
  return BUILDINGS.find((b) => b.id === id);
}
