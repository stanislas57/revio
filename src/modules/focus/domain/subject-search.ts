/**
 * Searching a subject by its name in the Focus start screen: case and accents are ignored (« Éco » finds
 * « Économie », « physique » finds « Physique-Chimie »). Pure, no I/O.
 */

/** Lower case, no accents, single spaces: the form in which names and queries are compared. */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** The subjects whose name contains the query (every word of it); the whole list when the query is empty. */
export function filterSubjects<T extends { name: string }>(subjects: readonly T[], query: string): T[] {
  const words = normalizeSearch(query).split(" ").filter(Boolean);
  if (words.length === 0) return [...subjects];
  return subjects.filter((s) => {
    const name = normalizeSearch(s.name);
    return words.every((w) => name.includes(w));
  });
}

/**
 * The results of a search with the chosen subject kept in sight: if it is not among them, it comes first
 * (`pinned: true`), so a search never makes the choice disappear.
 */
export function withChosen<T extends { id: string }>(
  results: readonly T[],
  all: readonly T[],
  chosenId: string,
): { items: T[]; pinned: T | null } {
  if (!chosenId || results.some((s) => s.id === chosenId)) return { items: [...results], pinned: null };
  const chosen = all.find((s) => s.id === chosenId);
  return chosen ? { items: [chosen, ...results], pinned: chosen } : { items: [...results], pinned: null };
}
