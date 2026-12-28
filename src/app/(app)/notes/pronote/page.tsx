import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { NotImplemented } from "@/components/states/not-implemented";
import { BackToNotes } from "@/modules/academic/components/back-to-notes";
import { PronoteConnect } from "@/modules/academic/components/pronote-connect";
import { PronoteStatusCard } from "@/modules/academic/components/pronote-status";
import { getPronoteStatus } from "@/modules/academic/server/pronote-queries";

export const metadata: Metadata = { title: "Pronote" };
// A sync reads every period of the year from Pronote: give it time.
export const maxDuration = 60;

export default async function PronotePage() {
  const status = await getPronoteStatus();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <BackToNotes />
        <PageHeader title="Mes notes Pronote" description="Tes notes arrivent toutes seules dans Revio." />
      </div>

      {status.state === "connected" ? (
        <PronoteStatusCard
          establishment={status.establishment}
          lastSyncedAt={status.lastSyncedAt}
          lastError={status.lastError}
          grades={status.grades}
          scheduled={status.scheduled}
        />
      ) : status.state === "disconnected" ? (
        <PronoteConnect />
      ) : (
        <NotImplemented feature="La connexion à Pronote n'est pas encore activée sur ce site (clé de chiffrement manquante côté serveur)." />
      )}

      <section aria-labelledby="pronote-rules" className="space-y-2 text-sm text-revio-text-readable">
        <h2 id="pronote-rules" className="font-heading text-base font-bold text-foreground">
          Ce que fait Revio
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Il lit seulement tes notes : matière, note, barème, coefficient, date et intitulé du devoir. Rien
            d&apos;autre (ni absences, ni messages, ni emploi du temps).
          </li>
          <li>
            Ton mot de passe n&apos;est jamais demandé. Revio garde seulement la clé de connexion que Pronote
            donne, chiffrée, et la renouvelle à chaque synchro.
          </li>
          <li>
            Une matière qui porte le même nom qu&apos;une des tiennes est complétée, pas dupliquée. Tes notes
            tapées à la main ne sont jamais modifiées.
          </li>
          <li>
            Les absences, dispenses et notes non rendues sans valeur ne comptent pas ; une note « comptée 0 »
            par Pronote compte 0 (convention Revio, ta moyenne officielle reste celle de
            l&apos;établissement).
          </li>
          <li>
            Connexion non officielle : Pronote ne la propose pas aux autres applications. Elle peut
            s&apos;arrêter si Pronote change.
          </li>
        </ul>
      </section>
    </div>
  );
}
