import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Sprout } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { ForestProgress } from "@/modules/forest/components/forest-progress";
import { ForestScene } from "@/modules/forest/components/forest-scene";
import { ForestShop } from "@/modules/forest/components/forest-shop";
import type { SpeciesId } from "@/modules/forest/domain/catalog";
import { getMyForestOrNull } from "@/modules/forest/server/queries";

export const metadata: Metadata = { title: "Ma forêt" };

const Back = () => (
  <Link
    href="/profil"
    className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
  >
    <ArrowLeft className="size-4" aria-hidden /> Retour au profil
  </Link>
);

export default async function ForestPage() {
  await requireUser();
  const forest = await getMyForestOrNull();
  if (!forest) {
    return (
      <>
        <Back />
        <PageHeader title="Ma forêt" description="Chaque séance fait pousser ta forêt." />
        <EmptyState
          icon={Sprout}
          title="Ta forêt n'est pas disponible pour l'instant"
          description="Rien n'est perdu : ton XP et tes arbres sont gardés. Réessaie dans un instant."
        >
          <Button asChild className="min-h-11">
            <Link href="/profil/foret">Réessayer</Link>
          </Button>
        </EmptyState>
      </>
    );
  }
  const planted: Partial<Record<SpeciesId, number>> = {};
  for (const t of forest.trees) planted[t.species] = (planted[t.species] ?? 0) + 1;
  return (
    <>
      <Back />
      <PageHeader title="Ma forêt" description="Chaque séance fait pousser ta forêt." />
      <div className="space-y-6">
        <section
          aria-labelledby="balance-title"
          className="flex flex-col gap-2 [border-radius:30px_26px_32px_28px/26px_32px_28px_30px] bg-revio-deep p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          <div>
            <h2 id="balance-title" className="text-sm font-semibold opacity-90">
              XP à dépenser
            </h2>
            <p className="font-heading text-4xl font-extrabold tabular-nums">{forest.balance}</p>
          </div>
          <p className="text-sm opacity-90 sm:max-w-[14rem] sm:text-right">
            Ton niveau ne baisse jamais quand tu dépenses.
          </p>
        </section>

        {forest.balance === 0 && forest.trees.length === 0 && (
          <EmptyState
            icon={Sprout}
            title="Ta forêt attend son premier arbre"
            description="Révise avec Focus : chaque minute te rapporte de l'XP pour planter."
          >
            <Button asChild className="min-h-11">
              <Link href="/focus">Lance une séance</Link>
            </Button>
          </EmptyState>
        )}

        <ForestScene trees={forest.trees} />

        <section aria-labelledby="progress-title" className="space-y-3">
          <h2 id="progress-title" className="font-heading text-2xl font-extrabold">
            Ma progression
          </h2>
          <ForestProgress trees={forest.trees} balance={forest.balance} showFocusLink />
        </section>

        <section aria-labelledby="shop-title" className="space-y-3">
          <h2 id="shop-title" className="font-heading text-2xl font-extrabold">
            Boutique
          </h2>
          <ForestShop balance={forest.balance} planted={planted} />
        </section>
      </div>
    </>
  );
}
