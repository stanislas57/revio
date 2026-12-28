import Link from "next/link";
import { CameraOff } from "lucide-react";
import type { PhotoState } from "../server/queries";

const MESSAGES: Record<
  Exclude<PhotoState["state"], "ready" | "added">,
  { text: string; settings: boolean }
> = {
  private: {
    text: "Cette séance n'était pas partagée avec tes amis : elle n'a rien publié, donc pas de photo. Pour les prochaines, active « Partager mes séances par défaut ».",
    settings: true,
  },
  "not-posted": {
    text: "Cette séance n'a pas été publiée dans le fil, donc pas de photo. Pour les prochaines, active « Publier mes séances dans le fil ».",
    settings: true,
  },
  expired: {
    text: "La photo s'ajoute dans les 30 minutes qui suivent la fin de la séance. C'est passé pour celle-ci.",
    settings: false,
  },
  unavailable: {
    text: "Les photos ne sont pas disponibles pour le moment. Réessaie plus tard.",
    settings: false,
  },
};

/** On the summary, when no photo can be added: says why instead of showing nothing (D-109). */
export function PhotoUnavailable({ state }: { state: keyof typeof MESSAGES }) {
  const { text, settings } = MESSAGES[state];
  return (
    <section
      aria-label="Photo de la séance"
      className="flex gap-3 rounded-[28px] bg-card p-4 text-sm ring-1 ring-revio-lilac-line dark:ring-white/10"
    >
      <CameraOff aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="space-y-2">
        <p>{text}</p>
        {settings && (
          <Link href="/profil#reglages" className="font-semibold text-primary underline underline-offset-4">
            Ouvrir mes réglages
          </Link>
        )}
      </div>
    </section>
  );
}
