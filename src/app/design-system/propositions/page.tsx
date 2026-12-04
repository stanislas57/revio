import type { Metadata } from "next";
import { MockBadge } from "@/components/states/not-implemented";
import { Proposals } from "./proposals";

export const metadata: Metadata = {
  title: "Propositions",
  description: "Trois dégradés pour les carrés de l'Accueil et trois pastilles organiques, à choisir.",
  robots: { index: false, follow: false },
};

/** Public page of proposals to choose from (not linked from the app): nothing here is applied yet. */
export default function ProposalsPage() {
  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10">
        <header className="space-y-3">
          <h1 className="font-heading text-4xl font-black tracking-[-0.04em] sm:text-5xl">Propositions</h1>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <MockBadge /> Aperçus à choisir, avec des données inventées. Rien n&apos;est encore appliqué dans
            l&apos;app : dis « dégradé A, B ou C » et « pastille 1, 2 ou 3 ».
          </p>
        </header>
        <Proposals />
      </div>
    </main>
  );
}
