import { LinkCard } from "@/components/revio/link-card";
import { cardRadius } from "@/components/revio/organic-radius";
import type { MyForest } from "../server/queries";
import { ForestProgress } from "./forest-progress";

/**
 * « Ma forêt » on the profile: the XP to spend, the trees planted, the bonus and the next step. The whole card leads to the
 * forest page. When the forest cannot be read, it says so kindly and still leads to the page.
 */
export function ForestCard({ forest }: { forest: MyForest | null }) {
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
        {forest ? (
          <>
            <p className="text-base text-revio-text-readable">
              {forest.balance} XP à dépenser. Chaque séance fait pousser ta forêt.
            </p>
            <ForestProgress trees={forest.trees} balance={forest.balance} />
          </>
        ) : (
          <p className="text-base">
            Ta forêt n&apos;est pas disponible pour l&apos;instant. Réessaie un peu plus tard : rien
            n&apos;est perdu.
          </p>
        )}
      </section>
    </LinkCard>
  );
}
