"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { isSyncStale } from "../domain/pronote";
import { disconnectEcoleDirecte, syncEcoleDirecte } from "../server/ecoledirecte-actions";
import { disconnectPronote, syncPronote } from "../server/pronote-actions";

export type SchoolService = "pronote" | "ecoledirecte";
const SERVICE = {
  pronote: { name: "Pronote", sync: syncPronote, disconnect: disconnectPronote, extra: "" },
  ecoledirecte: {
    name: "École Directe",
    sync: syncEcoleDirecte,
    disconnect: disconnectEcoleDirecte,
    extra: " Ton mot de passe est gardé chiffré pour pouvoir relire tes notes.",
  },
} as const;

const rtf = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });
function ago(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return rtf.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  return hours < 24 ? rtf.format(-hours, "hour") : rtf.format(-Math.round(hours / 24), "day");
}

/** The linked school account: when it was last read, « Synchroniser », « Déconnecter » (D-110, D-111). */
export function PronoteStatusCard({
  service = "pronote",
  establishment,
  lastSyncedAt,
  lastError,
  grades,
  scheduled = false,
}: {
  service?: SchoolService;
  scheduled?: boolean;
  establishment: string | null;
  lastSyncedAt: string | null;
  lastError: string | null;
  grades: number;
}) {
  const [pending, startTransition] = useTransition();
  const { name, extra } = SERVICE[service];

  const sync = () =>
    startTransition(async () => {
      const res = await SERVICE[service].sync({ force: true });
      if (!res.ok) toast.error(res.error.message);
      else if (res.data)
        toast.success(
          res.data.created > 0
            ? `${res.data.created} nouvelle${res.data.created > 1 ? "s" : ""} note${res.data.created > 1 ? "s" : ""}.`
            : "Tes notes sont à jour.",
        );
      else toast.success("Tes notes viennent d'être synchronisées.");
    });
  const disconnect = (erase: boolean) =>
    startTransition(async () => {
      const res = await SERVICE[service].disconnect({ erase });
      if (!res.ok) toast.error(res.error.message);
      else
        toast.success(
          erase ? `${name} déconnecté, ses notes sont effacées.` : `${name} déconnecté, tes notes restent.`,
        );
    });

  return (
    <section
      aria-labelledby="pronote-status-title"
      className="relative space-y-4 overflow-hidden [border-radius:36px_28px_40px_32px] bg-[linear-gradient(160deg,#137c58,#0d6150_55%,#0b4c46)] p-5 text-white sm:p-6"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -top-14 -right-12 size-44 rounded-full bg-revio-lime/20"
      />
      <div className="relative">
        <p className="text-sm font-semibold text-[#d9f0e9]">Compte école</p>
        <h2 id="pronote-status-title" className="font-heading text-3xl font-black">
          {name} est connecté
        </h2>
        {establishment && <p className="mt-1 text-[#d9f0e9]">{establishment}</p>}
      </div>
      <dl className="relative grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-2xl bg-white/12 p-3 ring-1 ring-white/25">
          <dt className="text-[#d9f0e9]">Notes synchronisées</dt>
          <dd className="font-heading text-2xl font-black tabular-nums">{grades}</dd>
        </div>
        <div className="rounded-2xl bg-revio-lime p-3 text-revio-midnight">
          <dt>Dernière synchro</dt>
          <dd className="font-heading text-lg font-black">
            {lastSyncedAt ? ago(lastSyncedAt) : "pas encore"}
          </dd>
        </div>
      </dl>
      {lastError && (
        <p role="alert" className="relative rounded-2xl bg-white p-3 text-sm font-semibold text-[#0b4c46]">
          {lastError}
        </p>
      )}
      <div className="relative flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          onClick={sync}
          disabled={pending}
          className="min-h-12 grow rounded-full bg-revio-lime font-heading font-bold text-revio-midnight hover:bg-revio-lime/90"
        >
          <RefreshCw
            aria-hidden
            className={pending ? "animate-spin motion-reduce:animate-none" : undefined}
          />
          {pending ? "Synchronisation…" : "Synchroniser maintenant"}
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              className="min-h-12 rounded-full border-2 border-white/40 bg-transparent font-heading font-bold text-white hover:bg-white/10 hover:text-white"
            >
              Déconnecter
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Déconnecter {name} ?</AlertDialogTitle>
              <AlertDialogDescription>
                Revio oublie la connexion à ton compte {name}. Tu choisis ce que deviennent les notes déjà
                récupérées.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-col gap-2 sm:flex-col">
              <Button type="button" className="min-h-11" onClick={() => disconnect(false)}>
                Déconnecter et garder mes notes
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="min-h-11"
                onClick={() => disconnect(true)}
              >
                Déconnecter et effacer les notes {name}
              </Button>
              <AlertDialogCancel className="min-h-11">Annuler</AlertDialogCancel>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      <p className="relative text-xs text-[#d9f0e9]">
        {scheduled
          ? "Revio relit tes notes toutes les heures, même quand l'application est fermée."
          : "Revio relit tes notes quand tu ouvres Mes notes, au plus toutes les 2 heures."}{" "}
        Connexion non officielle : elle peut s&apos;arrêter si {name} change.{extra}
      </p>
    </section>
  );
}

/** On Mes notes: reads Pronote again in the background when the last sync is older than 2 hours. Shows nothing. */
export function PronoteAutoSync({
  lastSyncedAt,
  service = "pronote",
}: {
  lastSyncedAt: string | null;
  service?: SchoolService;
}) {
  const started = useRef(false);
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (started.current || !isSyncStale(lastSyncedAt)) return;
    started.current = true;
    const { name, sync } = SERVICE[service];
    setStatus(`Synchronisation avec ${name}…`);
    void sync().then((res) => setStatus(res.ok ? `Notes ${name} à jour.` : ""));
  }, [lastSyncedAt, service]);
  return (
    <p role="status" className="sr-only">
      {status}
    </p>
  );
}
