import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { NotImplemented } from "@/components/states/not-implemented";
import { BackToNotes } from "@/modules/academic/components/back-to-notes";
import { EcoleDirecteConnect } from "@/modules/academic/components/ecoledirecte-connect";
import { PronoteStatusCard } from "@/modules/academic/components/pronote-status";
import { getPronoteStatus } from "@/modules/academic/server/pronote-queries";

export const metadata: Metadata = { title: "École Directe" };
export const maxDuration = 60;

export default async function EcoleDirectePage() {
  const status = await getPronoteStatus("ecoledirecte");
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <BackToNotes />
        <PageHeader
          title="Mes notes École Directe"
          description="Tes notes arrivent toutes seules dans Revio."
        />
      </div>

      {status.state === "connected" ? (
        <PronoteStatusCard
          service="ecoledirecte"
          establishment={status.establishment}
          lastSyncedAt={status.lastSyncedAt}
          lastError={status.lastError}
          grades={status.grades}
          scheduled={status.scheduled}
        />
      ) : status.state === "disconnected" ? (
        <EcoleDirecteConnect />
      ) : (
        <NotImplemented feature="La connexion à École Directe n'est pas encore activée sur ce site (clé de chiffrement manquante côté serveur)." />
      )}

      <section aria-labelledby="ed-rules" className="space-y-2 text-sm text-revio-text-readable">
        <h2 id="ed-rules" className="font-heading text-base font-bold text-foreground">
          Ce que fait Revio
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Il lit seulement tes notes : matière, note, barème, coefficient, date et intitulé du devoir. Rien
            d&apos;autre (ni absences, ni messages, ni emploi du temps).
          </li>
          <li>
            École Directe ne donne pas de clé durable : pour relire tes notes, Revio garde ton identifiant,
            ton mot de passe et ta réponse à la question de sécurité, chiffrés. Ils sont effacés quand tu
            déconnectes.
          </li>
          <li>
            Une matière qui porte le même nom qu&apos;une des tiennes est complétée, pas dupliquée. Tes notes
            tapées à la main ne sont jamais modifiées.
          </li>
          <li>
            Les absences, dispenses et notes « non significatives » ne comptent pas (convention Revio, ta
            moyenne officielle reste celle de l&apos;établissement).
          </li>
          <li>
            Connexion non officielle : École Directe ne la propose pas aux autres applications. Elle peut
            s&apos;arrêter si École Directe change.
          </li>
        </ul>
      </section>
    </div>
  );
}
