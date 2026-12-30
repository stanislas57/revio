"use client";

import { cn } from "@/lib/utils";
import { clockOffsetMs, elapsedSeconds } from "@/modules/focus/domain/elapsed";
import { useNow } from "@/modules/focus/components/use-now";
import type { LiveFriend } from "../contracts";
import { initials, userLabel } from "../domain/names";
import { JoinButton } from "./join-button";

/**
 * « En révision maintenant », at the very top of Amis (passe de finition, D-135): one small icon per friend in a shared
 * session, with a live ring. The name and the minutes are on the icon for screen readers and on hover; the subject only
 * when the friend shares it. A friend who accepts it is joined by tapping their icon (the ▶ badge).
 */
export function FriendsStudying({ friends }: { friends: LiveFriend[] }) {
  const now = useNow();

  if (friends.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-revio-text-readable">
        <span aria-hidden className="size-2 rounded-full bg-revio-lilac-line" /> Aucun ami ne révise en ce
        moment.
      </p>
    );
  }

  return (
    <section aria-label="En révision maintenant" className="flex items-center gap-3">
      <p className="flex shrink-0 items-center gap-2 text-sm font-bold">
        <span aria-hidden className="relative flex size-2.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-revio-lime opacity-75 motion-reduce:animate-none" />
          <span className="relative inline-flex size-2.5 rounded-full bg-[#5fc23a]" />
        </span>
        {friends.length} ami{friends.length > 1 ? "s révisent" : " révise"} en ce moment
      </p>
      <ul className="-my-1 flex min-w-0 gap-2 overflow-x-auto py-1">
        {friends.map((f, i) => {
          const seconds = now === null ? null : elapsedSeconds(f, now + clockOffsetMs(f.serverNow, now));
          const minutes = seconds === null ? 0 : Math.floor(seconds / 60);
          const name = userLabel(f.user);
          const detail = `${f.subjectName ? `${f.subjectName}, ` : ""}${minutes} min${f.status === "paused" ? " (pause)" : ""}`;
          const face = (
            <span className="relative block rounded-full bg-[conic-gradient(#aef368,#bfe3d7,#137c58,#aef368)] p-[2.5px]">
              <span
                className={cn(
                  "grid size-10 place-items-center rounded-full border-2 border-background font-heading text-xs font-black",
                  i % 2 ? "bg-[#efffc4] text-revio-midnight" : "bg-primary text-primary-foreground",
                )}
              >
                {initials(f.user)}
              </span>
              {f.canJoin && (
                <span
                  aria-hidden
                  className="absolute -right-0.5 -bottom-0.5 grid size-4 place-items-center rounded-full bg-revio-lime text-[8px] text-revio-midnight ring-2 ring-background"
                >
                  ▶
                </span>
              )}
            </span>
          );
          return (
            <li key={f.sessionId} title={`${name} · ${detail}`} className="shrink-0">
              <span className="sr-only">
                {name} : {detail}
              </span>
              {f.canJoin ? (
                <JoinButton sessionId={f.sessionId} name={name}>
                  {face}
                </JoinButton>
              ) : (
                face
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
