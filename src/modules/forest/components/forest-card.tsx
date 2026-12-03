import { LinkCard } from "@/components/revio/link-card";
import { cardRadius } from "@/components/revio/organic-radius";
import type { MyVillage } from "../server/queries";
import { IslandProgress } from "./island-progress";
import { VillageScene } from "./village-scene";

/**
 * « Mon île » on the profile: the island itself, its progression and the next step. The whole card leads to the island
 * page. When the island cannot be read, it says so kindly and still leads to the page.
 */
export function IslandCard({ village }: { village: MyVillage | null }) {
  return (
    <LinkCard href="/profil/village" label="Voir mon île" className="[border-radius:inherit]">
      <section
        aria-labelledby="island-title"
        style={cardRadius(2)}
        className="grid gap-5 border-[1.5px] border-revio-lilac-line bg-card p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center"
      >
        <div className="space-y-3">
          <h2 id="island-title" className="font-heading text-2xl font-extrabold">
            Mon île
          </h2>
          {village ? (
            <>
              <p className="text-base text-revio-text-readable">
                {village.balance} XP à dépenser. Chaque séance fait grandir ton île.
              </p>
              <IslandProgress built={village.built.map((b) => b.id)} balance={village.balance} />
            </>
          ) : (
            <p className="text-base">
              Ton île n&apos;est pas disponible pour l&apos;instant. Réessaie un peu plus tard : rien
              n&apos;est perdu.
            </p>
          )}
        </div>
        <VillageScene built={village ? village.built.map((b) => b.id) : []} />
      </section>
    </LinkCard>
  );
}
