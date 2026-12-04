/**
 * How the trees look. Cosmetic only: an ordinary tree gets one of several drawings from the id of its session, which
 * changes neither its size nor what it takes to plant it.
 */
import type { Tree } from "./forest";
import { seeded } from "./scene";

export const ORDINARY_KINDS = ["oak", "poplar", "fir", "birch", "parasol"] as const;
export type OrdinaryKind = (typeof ORDINARY_KINDS)[number];

/** The drawing of an ordinary tree: the same session always gives the same one. */
export function ordinaryKind(key: string): OrdinaryKind {
  return ORDINARY_KINDS[Math.floor(seeded(key, 4) * ORDINARY_KINDS.length)]!;
}

type Counted = OrdinaryKind | "cherry" | "maple" | "sequoia" | "sprout";

const COUNT_WORDS: readonly [Counted, one: string, many: string][] = [
  ["oak", "chêne", "chênes"],
  ["poplar", "peuplier", "peupliers"],
  ["fir", "sapin", "sapins"],
  ["birch", "bouleau", "bouleaux"],
  ["parasol", "pin parasol", "pins parasols"],
  ["cherry", "cerisier", "cerisiers"],
  ["maple", "érable rouge", "érables rouges"],
  ["sequoia", "séquoia", "séquoias"],
  ["sprout", "pousse", "pousses"],
];

/** An ordinary sprout does not show its kind yet. */
function counted(tree: Pick<Tree, "sessionId" | "size" | "species">): Counted {
  if (tree.species !== "oak") return tree.species;
  return tree.size === "sprout" ? "sprout" : ordinaryKind(tree.sessionId);
}

/** The text alternative of the picture of the forest: how many trees, and how many of each. */
export function describeForest(trees: readonly Pick<Tree, "sessionId" | "size" | "species">[]): string {
  const kinds = trees.map(counted);
  const detail = COUNT_WORDS.flatMap(([kind, one, many]) => {
    const n = kinds.filter((k) => k === kind).length;
    return n > 0 ? [`${n} ${n > 1 ? many : one}`] : [];
  });
  const total = `Ta forêt : ${trees.length} arbre${trees.length > 1 ? "s" : ""}`;
  return detail.length > 0 ? `${total} (${detail.join(", ")})` : total;
}
