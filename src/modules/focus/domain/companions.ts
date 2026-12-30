/**
 * « Revio idéal » session screen (D-128): the friends revising at the same time, in one short line.
 * Empty list: no line at all.
 */
export function companionsLine(names: readonly string[]): string | null {
  const unique = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
  if (unique.length === 0) return null;
  if (unique.length === 1) return `${unique[0]} révise avec toi 👊`;
  if (unique.length === 2) return `${unique[0]} et ${unique[1]} révisent avec toi 👊`;
  const others = unique.length - 1;
  return `${unique[0]} et ${others} amis révisent avec toi 👊`;
}

/** The line under the tree: what the tree is doing now, from the share of the planned time done (0..1, null = free). */
export function growthLine(progress: number | null): string {
  if (progress === null) return "Ton arbre pousse avec toi 🌱";
  if (progress >= 1) return "Temps atteint : termine pour planter ton arbre 🌳";
  if (progress >= 0.8) return "Ton arbre a presque fini de pousser";
  if (progress >= 0.4) return "Ton arbre grandit, continue 💪";
  return "Ton arbre commence à pousser 🌱";
}
