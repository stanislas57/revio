import Link from "next/link";
import type { Priority } from "../domain/tonight";
import { nextAction } from "../domain/today";
import { TodayLaunch } from "./today-launch";

/**
 * End of a session that is not part of an organised evening (D-128): what Revio suggests next (same rule as
 * « Aujourd'hui », a Revio convention), one tap to start it, or « Arrêter pour ce soir ».
 */
export function NextUp({
  priorities,
  justDone,
  share,
}: {
  priorities: readonly Priority[];
  /** Name of the subject just revised: suggested again only if it is the only one left. */
  justDone: string | null;
  share: boolean;
}) {
  const others = priorities.filter((p) => p.name !== justDone);
  const action = nextAction(others.length > 0 ? others : priorities);
  const title = action.subjectName
    ? `${action.subjectName} · ${action.minutes} min`
    : `Séance libre · ${action.minutes} min`;
  return (
    <section
      aria-labelledby="next-up-title"
      className="space-y-3 rounded-[28px] bg-[linear-gradient(160deg,#1b9f7a_0%,#0d6150_55%,#0b4c46_100%)] p-5 text-white"
    >
      <div>
        <h2 id="next-up-title" className="text-xs font-bold tracking-wider text-[#bfe3d7] uppercase">
          Ensuite
        </h2>
        <p className="mt-1 font-heading text-xl font-black">{title}</p>
        <p className="mt-0.5 text-sm text-[#d9f0e9]">{action.reason}</p>
      </div>
      <TodayLaunch
        subjectId={action.subjectId}
        minutes={action.minutes}
        share={share}
        label={`Lancer ${title}`}
      />
      <Link
        href="/accueil"
        className="flex min-h-11 items-center justify-center rounded-full border-2 border-white/40 font-heading text-sm font-bold text-white outline-none focus-visible:ring-4 focus-visible:ring-white/60"
      >
        Arrêter pour ce soir
      </Link>
      <p className="text-center text-xs text-[#bfe3d7]">
        Choix Revio : convention Revio, pas celle de ton lycée.
      </p>
    </section>
  );
}
