import { Timer } from "lucide-react";
import { SquareTile } from "@/components/revio/square-tile";
import { formatMinutes } from "../domain/format";

/** Home: finished Focus sessions and total time studied, as a small square. Leads to the statistics. */
export function HomeSessionsCard({ sessions, totalMinutes }: { sessions: number; totalMinutes: number }) {
  return (
    <SquareTile
      href="/profil/statistiques"
      label="Voir mes statistiques"
      icon={Timer}
      title="Séances"
      value={String(sessions)}
      tone="lilac"
      n={2}
      hint={
        sessions === 0
          ? "Lance ta première séance Focus."
          : `${formatMinutes(totalMinutes)} de révision au total.`
      }
    />
  );
}
