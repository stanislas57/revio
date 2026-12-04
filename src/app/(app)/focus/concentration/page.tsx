import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BellOff, Smartphone } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/auth";
import { cardRadius } from "@/components/revio/organic-radius";

export const metadata: Metadata = { title: "Ne pas être dérangé·e" };

const STEPS = [
  {
    title: "iPhone",
    items: [
      "Ouvre le Centre de contrôle (glisse depuis le coin en haut à droite) puis touche « Concentration ».",
      "Choisis « Ne pas déranger », ou crée un mode « Révisions » dans Réglages > Concentration.",
      "Dans ce mode, choisis les seules personnes et applis qui peuvent te joindre.",
    ],
  },
  {
    title: "Android",
    items: [
      "Ouvre les réglages rapides (glisse depuis le haut de l'écran) et active « Ne pas déranger ».",
      "Ou va dans Réglages > Bien-être numérique et contrôle parental, puis « Mode Concentration » (selon le téléphone).",
      "Choisis les applis qui restent autorisées (Revio, musique, calculatrice…).",
    ],
  },
] as const;

export default async function ConcentrationPage() {
  await requireUser();
  return (
    <>
      <Link
        href="/focus"
        className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Retour à Réviser
      </Link>
      <PageHeader title="Ne pas être dérangé·e" description="Prépare ton téléphone avant de te lancer." />
      <div className="space-y-6">
        <section
          aria-labelledby="honest-title"
          style={cardRadius(1)}
          className="flex gap-3 bg-revio-lilac p-5"
        >
          <BellOff className="mt-1 size-6 shrink-0 text-brand-text" aria-hidden />
          <div className="space-y-1">
            <h2 id="honest-title" className="font-heading text-xl font-extrabold">
              Ce que Revio peut faire, et ce qu&apos;il ne peut pas
            </h2>
            <p className="text-base">
              Pendant une séance, Revio reste en plein écran et garde ton écran allumé quand ton navigateur le
              permet. Il te prévient aussi si tu quittes l&apos;appli.
            </p>
            <p className="text-base font-semibold">
              Mais un site ne peut pas bloquer tes autres applis ni couper tes notifications : c&apos;est à
              toi de l&apos;activer, en 10 secondes.
            </p>
          </div>
        </section>

        <ul aria-label="Selon ton téléphone" className="grid gap-4 md:grid-cols-2">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              style={cardRadius(i + 2)}
              className="border-[1.5px] border-revio-lilac-line bg-card p-5"
            >
              <h2 className="mb-3 flex items-center gap-2 font-heading text-xl font-extrabold">
                <Smartphone className="size-5 text-brand-text" aria-hidden /> {s.title}
              </h2>
              <ol className="list-decimal space-y-2 pl-5 text-base">
                {s.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </li>
          ))}
        </ul>

        <p className="text-sm text-revio-text-readable">
          Les noms changent selon la marque et la version du téléphone : cherche « Ne pas déranger » ou «
          Concentration » dans les réglages. Quand ta séance est finie, désactive le mode pour retrouver tes
          notifications.
        </p>
      </div>
    </>
  );
}
