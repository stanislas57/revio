import type { Metadata } from "next";
import { MockBadge } from "@/components/states/not-implemented";
import { WeekPrototype } from "./week-prototype";

export const metadata: Metadata = {
  title: "Prototype : semaine de l'agenda",
  description: "Trois variantes de la semaine sur téléphone, avec des données d'exemple.",
  robots: { index: false, follow: false },
};

const VARIANTS = [
  {
    id: "A",
    title: "A · Zoom et glisser, week-end à part",
    text: "Lundi à vendredi plus larges, samedi et dimanche en bande plus étroite à droite. Pincer ou − / + pour zoomer, glisser pour se déplacer. Pas de choix 5 / 7 jours.",
  },
  {
    id: "B",
    title: "B · Bascule « Lun–Ven » / « Semaine entière »",
    text: "Pas de geste : un choix retenu sur l'appareil. 5 jours = cinq colonnes égales et plus larges ; 7 jours = comme aujourd'hui, avec des cartes aux coins droits.",
  },
  {
    id: "C",
    title: "C · Les deux combinés",
    text: "Le choix 5 / 7 jours, puis le zoom et le glisser dans chaque mode ; le week-end est à part quand les 7 jours sont affichés.",
  },
] as const;

/** Public prototype, not linked from the app: nothing here reads or writes real data. */
export default function AgendaWeekPrototypePage() {
  return (
    <main className="min-h-dvh bg-background pb-16">
      <div className="mx-auto max-w-5xl space-y-10 py-10">
        <header className="space-y-3 px-4 sm:px-0">
          <h1 className="font-heading text-3xl font-black tracking-[-0.04em] sm:text-4xl">
            Prototype : la semaine de l&apos;agenda sur téléphone
          </h1>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <MockBadge /> Événements inventés. Ce n&apos;est pas l&apos;Agenda réel, rien n&apos;est lu ni
            enregistré. Ouvre cette page sur un téléphone (ou à 375 px) pour juger.
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Mardi 11 h : un cours de 25 minutes. Mercredi : trois cours en même temps.</li>
            <li>Vendredi : « Éducation physique et sportive », un nom très long.</li>
            <li>Les cartes ont les coins presque droits : le début et la fin se lisent sur la hauteur.</li>
          </ul>
        </header>

        {VARIANTS.map((v) => (
          <section key={v.id} aria-labelledby={`v-${v.id}`} className="space-y-3">
            <div className="space-y-1 px-4 sm:px-0">
              <h2 id={`v-${v.id}`} className="font-heading text-xl font-bold">
                {v.title}
              </h2>
              <p className="text-sm text-muted-foreground">{v.text}</p>
            </div>
            <WeekPrototype variant={v.id} />
          </section>
        ))}
      </div>
    </main>
  );
}
