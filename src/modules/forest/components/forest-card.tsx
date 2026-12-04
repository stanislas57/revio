import { LinkCard } from "@/components/revio/link-card";
import { cardRadius } from "@/components/revio/organic-radius";
import type { Tree } from "../domain/forest";
import { TreeArt } from "./tree-art";

const SHOWN = 5;

/**
 * « Ma forêt » on the profile: the number of trees and the latest ones, the whole card leading to the forest. `trees` null
 * means the forest could not be read: it says so kindly and still leads to the page.
 */
export function ForestCard({ trees }: { trees: Tree[] | null }) {
  const count = trees?.length ?? 0;
  return (
    <LinkCard href="/profil/foret" label="Voir ma forêt" className="[border-radius:inherit]">
      <section
        aria-labelledby="forest-title"
        style={cardRadius(2)}
        className="space-y-3 border-[1.5px] border-revio-lilac-line bg-card p-5"
      >
        <h2 id="forest-title" className="font-heading text-2xl font-extrabold">
          Ma forêt
        </h2>
        <p className="text-base text-revio-text-readable">
          {trees === null
            ? "Ta forêt n'est pas disponible pour l'instant. Rien n'est perdu : réessaie un peu plus tard."
            : count === 0
              ? "Révise 10 minutes pour planter ton premier arbre."
              : `${count} arbre${count > 1 ? "s" : ""} planté${count > 1 ? "s" : ""} en révisant.`}
        </p>
        {trees && count > 0 && (
          <div aria-hidden className="flex items-end gap-1">
            {trees.slice(0, SHOWN).map((t) => (
              <TreeArt
                key={t.sessionId}
                size={t.size}
                species={t.species}
                seed={t.sessionId}
                className="h-16 w-auto"
              />
            ))}
          </div>
        )}
      </section>
    </LinkCard>
  );
}
