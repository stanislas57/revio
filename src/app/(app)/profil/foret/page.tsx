import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Sprout } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { VillageScene } from "@/modules/village/components/village-scene";
import { VillageShop } from "@/modules/village/components/village-shop";
import { BONUS_CAP_PCT, villageBonusPct } from "@/modules/village/domain/bonus";
import { BUILDINGS } from "@/modules/village/domain/catalog";
import { IslandProgress } from "@/modules/village/components/island-progress";
import { getMyVillageOrNull } from "@/modules/village/server/queries";

export const metadata: Metadata = { title: "Mon village" };

export default async function VillagePage() {
  await requireUser();
  const village = await getMyVillageOrNull();
  if (!village) {
    return (
      <>
        <Link
          href="/profil"
          className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <ArrowLeft className="size-4" aria-hidden /> Retour au profil
        </Link>
        <PageHeader title="Mon village" description="Chaque séance fait grandir ton village." />
        <EmptyState
          icon={Sprout}
          title="Ton île n'est pas disponible pour l'instant"
          description="Rien n'est perdu : ton XP et tes bâtiments sont gardés. Réessaie dans un instant."
        >
          <Button asChild className="min-h-11">
            <Link href="/profil/village">Réessayer</Link>
          </Button>
        </EmptyState>
      </>
    );
  }
  const builtIds = village.built.map((b) => b.id);
  const bonus = villageBonusPct(builtIds);
  const complete = BUILDINGS.every((b) => builtIds.includes(b.id));
  return (
    <>
      <Link
        href="/profil"
        className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Retour au profil
      </Link>
      <PageHeader title="Mon village" description="Chaque séance fait grandir ton village." />
      <div className="space-y-6">
        <section
          aria-labelledby="balance-title"
          className="flex flex-col gap-2 [border-radius:30px_26px_32px_28px/26px_32px_28px_30px] bg-revio-deep p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          <div>
            <h2 id="balance-title" className="text-sm font-semibold opacity-90">
              XP à dépenser
            </h2>
            <p className="font-heading text-4xl font-extrabold tabular-nums">{village.balance}</p>
          </div>
          <p className="text-sm opacity-90 sm:max-w-[14rem] sm:text-right">
            Ton niveau ne baisse jamais quand tu dépenses.
          </p>
        </section>

        <p className="text-base font-semibold">
          {bonus > 0
            ? `Ton village te rapporte +${bonus} % d'XP à chaque séance terminée (maximum ${BONUS_CAP_PCT} %).`
            : `Chaque bâtiment ajoute un bonus d'XP à chaque séance terminée (jusqu'à +${BONUS_CAP_PCT} %).`}
        </p>

        {village.balance === 0 && village.built.length === 0 && (
          <EmptyState
            icon={Sprout}
            title="Ton village attend sa première séance"
            description="Révise avec Focus : chaque minute te rapporte de l'XP pour construire."
          >
            <Button asChild className="min-h-11">
              <Link href="/focus">Lance une séance</Link>
            </Button>
          </EmptyState>
        )}

        <VillageScene built={builtIds} />

        <section aria-labelledby="progress-title" className="space-y-3">
          <h2 id="progress-title" className="font-heading text-2xl font-extrabold">
            Ma progression
          </h2>
          <IslandProgress built={builtIds} balance={village.balance} showFocusLink />
        </section>

        <section aria-labelledby="shop-title" className="space-y-3">
          <h2 id="shop-title" className="font-heading text-2xl font-extrabold">
            Boutique
          </h2>
          <VillageShop balance={village.balance} built={builtIds} />
          {complete && (
            <p className="text-base font-semibold">
              Ton village est complet pour l&apos;instant. Bravo ! D&apos;autres bâtiments arrivent.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
