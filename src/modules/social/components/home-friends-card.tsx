import { Users } from "lucide-react";
import { SquareTile } from "@/components/revio/square-tile";

/** Home: number of friends and how many are studying right now, as a small square. Leads to Social. */
export function HomeFriendsCard({ friends, studyingNow }: { friends: number; studyingNow: number }) {
  return (
    <SquareTile
      href="/social"
      label="Voir mes amis"
      icon={Users}
      title="Amis"
      value={String(friends)}
      tone="deep"
      n={3}
      hint={
        <>
          {studyingNow > 0 && (
            <span aria-hidden className="mt-1 size-2.5 shrink-0 rounded-full bg-revio-lime" />
          )}
          <span>
            {friends === 0
              ? "Ajoute ton premier ami."
              : studyingNow > 0
                ? `${studyingNow} en révision maintenant`
                : "Personne ne révise en ce moment."}
          </span>
        </>
      }
    />
  );
}
