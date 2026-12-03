import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Sprout } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { ForestScene } from "@/modules/forest/components/forest-scene";
import { ForestView } from "@/modules/forest/components/forest-view";
import { RareCollection } from "@/modules/forest/components/rare-collection";
import { getMyForest } from "@/modules/forest/server/queries";

export const metadata: Metadata = { title: "Ma forêt" };

export default async function ForestPage() {
  await requireUser();
  const trees = await getMyForest();
  return (
    <>
      <Link
        href="/profil"
        className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Retour au profil
      </Link>
      <PageHeader
        title="Ma forêt"
        description={
          trees.length > 0
            ? `${trees.length} arbre${trees.length > 1 ? "s" : ""} planté${trees.length > 1 ? "s" : ""}. Toi seul peux les voir.`
            : "Chaque séance de révision plante un arbre."
        }
      />
      {trees.length > 0 ? (
        <div className="space-y-6">
          <ForestScene trees={trees} />
          <RareCollection trees={trees} />
          <details className="[border-radius:26px_22px_28px_24px/22px_28px_24px_26px] border-[1.5px] border-revio-lilac-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 font-heading text-sm font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              Voir la liste de mes arbres
            </summary>
            <div className="px-3 pb-4">
              <ForestView trees={trees} />
            </div>
          </details>
        </div>
      ) : (
        <EmptyState
          icon={Sprout}
          title="Ta forêt attend son premier arbre"
          description="Révise 10 minutes avec Focus : ta première pousse apparaîtra ici."
        >
          <Button asChild className="min-h-11">
            <Link href="/focus">Plante ton premier arbre</Link>
          </Button>
        </EmptyState>
      )}
    </>
  );
}
