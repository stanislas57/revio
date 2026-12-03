import Link from "next/link";
import { TREE_TIERS, type Tree } from "../domain/forest";
import { TreeArt, treeLabel } from "./tree-art";

/** At the end of a session: the tree it planted, or why it planted none. */
export function PlantedTree({ tree }: { tree: Tree | null }) {
  const rare = tree !== null && tree.species !== "oak";
  return (
    <section
      aria-label="Ton arbre"
      className="flex items-center gap-4 [border-radius:30px_36px_28px_34px/36px_30px_34px_28px] bg-brand-soft p-4"
    >
      <TreeArt
        size={tree?.size ?? null}
        species={tree?.species}
        seed={tree?.sessionId}
        className="h-24 w-auto shrink-0"
      />
      <div className="space-y-1">
        <p className="font-heading text-lg font-extrabold">
          {tree
            ? rare
              ? "Un arbre rare dans ta forêt !"
              : "Un arbre de plus dans ta forêt"
            : "Pas encore d'arbre"}
        </p>
        <p className="text-sm text-revio-text-readable">
          {tree
            ? treeLabel(tree.size, tree.species)
            : `Il faut au moins ${TREE_TIERS[0]!.minutes} minutes de révision pour planter un arbre.`}
        </p>
        <Link
          href="/profil/foret"
          className="inline-flex min-h-11 items-center text-sm font-bold text-brand-text underline underline-offset-4"
        >
          Voir ma forêt
        </Link>
      </div>
    </section>
  );
}
