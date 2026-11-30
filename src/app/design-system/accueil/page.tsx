import type { Metadata } from "next";
import { MockBadge } from "@/components/states/not-implemented";
import { VariantA, VariantB, VariantC } from "./variants";

export const metadata: Metadata = {
  title: "Prototype : Accueil",
  description: "Trois variantes d'un nouvel Accueil, avec des données d'exemple.",
  robots: { index: false, follow: false },
};

const VARIANTS = [
  {
    id: "A",
    title: "A · Bento",
    text: "Le salut, quatre petits carrés (niveau, série, séances, amis), puis trois grosses cartes : « Quelle note viser ? », « Mes notes » et le mode Focus avec son gros « Démarrer ».",
    Body: VariantA,
  },
  {
    id: "B",
    title: "B · Focus d'abord",
    text: "Un grand panneau violet profond avec « Démarrer » au centre, les petits carrés en bande qu'on fait glisser sur téléphone, puis « Quelle note viser ? » et « Mes notes ».",
    Body: VariantB,
  },
  {
    id: "C",
    title: "C · Ma journée",
    text: "Trois étapes numérotées (viser, réviser, noter), les petits carrés en dessous, et « Démarrer » qui reste collé en bas de l'écran sur téléphone.",
    Body: VariantC,
  },
] as const;

/** Public prototype, not linked from the app: invented figures, nothing read or written. The cards are real links. */
export default function HomePrototypePage() {
  return (
    <main className="min-h-dvh bg-background pb-24">
      <div className="mx-auto max-w-5xl space-y-12 px-4 py-10">
        <header className="space-y-3">
          <h1 className="font-heading text-3xl font-black tracking-[-0.04em] sm:text-4xl">
            Prototype : un nouvel Accueil
          </h1>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <MockBadge /> Chiffres inventés. Ce n&apos;est pas l&apos;Accueil réel. Les cartes et « Démarrer »
            mènent aux vraies pages (elles demandent d&apos;être connecté). Pensé pour le téléphone
            d&apos;abord : ouvre cette page à 375 px.
          </p>
        </header>
        {VARIANTS.map(({ id, title, text, Body }) => (
          <section key={id} aria-labelledby={`v-${id}`} className="space-y-4">
            <div className="space-y-1">
              <h2 id={`v-${id}`} className="font-heading text-xl font-bold">
                {title}
              </h2>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
            <div className="mx-auto max-w-[460px] rounded-[40px] border bg-card p-4 sm:max-w-none sm:p-6">
              <Body />
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
