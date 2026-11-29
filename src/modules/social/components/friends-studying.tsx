"use client";

import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { RevioRing } from "@/components/revio/revio-ring";
import { blobRadius, cardRadius } from "@/components/revio/organic-radius";
import { clockOffsetMs, elapsedSeconds } from "@/modules/focus/domain/elapsed";
import { useNow } from "@/modules/focus/components/use-now";
import type { LiveFriend } from "../contracts";
import { initials, userLabel } from "../domain/names";
import { JoinButton } from "./join-button";

/**
 * « En révision maintenant » as in the design: a card per friend in a shared Focus session (a ring of one hour of study
 * around the initials, the name, the subject when the friend shares it, the minutes, the pink dot), a column of avatars
 * on a phone. The subject is never shown when it is not shared; the arrow starts your own session next to your friend's, when they accept it.
 */
export function FriendsStudying({ friends }: { friends: LiveFriend[] }) {
  const now = useNow();

  if (friends.length === 0) {
    return (
      <p className="flex items-center gap-2 [border-radius:28px_22px_30px_24px/24px_30px_22px_28px] border border-dashed px-5 py-4 text-sm text-revio-text-readable">
        <BookOpen className="size-4" aria-hidden /> Aucun ami ne révise en ce moment.
      </p>
    );
  }

  return (
    <section
      className="flex flex-col gap-3.5 [border-radius:36px_28px_40px_30px/30px_38px_28px_36px] border bg-card px-5 py-[18px] text-left shadow-[0_18px_44px_rgba(123,47,247,0.05)]"
      aria-label="En révision maintenant"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-heading text-xl font-bold">En révision maintenant</h2>
        <p className="text-[13px] font-semibold text-revio-social-text">
          {friends.length} ami{friends.length > 1 ? "s révisent" : " révise"} en ce moment
        </p>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-3 md:grid md:grid-cols-[repeat(auto-fit,minmax(190px,1fr))] md:gap-3">
        {friends.map((f, i) => {
          const seconds = now === null ? null : elapsedSeconds(f, now + clockOffsetMs(f.serverNow, now));
          const minutes = seconds === null ? 0 : Math.floor(seconds / 60);
          const name = userLabel(f.user);
          const subject = f.subjectName ? `${f.subjectName}` : null;
          return (
            <li
              key={f.sessionId}
              style={cardRadius(i)}
              className="flex w-[84px] flex-col items-center gap-1.5 text-center md:w-auto md:flex-row md:gap-2.5 md:bg-brand-soft md:px-3 md:py-2.5 md:text-left"
            >
              {/* One turn of the ring is one hour of study. */}
              <RevioRing variant="presence" value={Math.min(1, minutes / 60)} size={52} stroke={4} live>
                <span
                  style={blobRadius(i)}
                  className={cn(
                    "flex size-full items-center justify-center text-[13px] font-bold",
                    i % 2 ? "bg-revio-lilac text-foreground" : "bg-revio-blush text-foreground",
                  )}
                >
                  {initials(f.user)}
                </span>
              </RevioRing>
              <span className="min-w-0">
                <strong className="block truncate text-sm">{name}</strong>
                <span className="block truncate text-xs text-revio-text-readable">
                  {subject ? `${subject} · ` : ""}
                  {minutes} min{f.status === "paused" ? " (pause)" : ""}
                </span>
              </span>
              {f.canJoin && (
                <span className="md:ml-auto">
                  <JoinButton sessionId={f.sessionId} name={name} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
