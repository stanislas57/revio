"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { LiveFriend } from "../contracts";
import { userLabel } from "../domain/names";
import { joinSession } from "../server/join-actions";

/**
 * The tiny « Rejoindre » line of Réviser (D-118): only when a friend is in a shared session that can be joined; one
 * line, the first of them. Friends never see a subject (D-16), so none is shown.
 */
export function JoinNowRow({ friends }: { friends: readonly LiveFriend[] }) {
  const [pending, startTransition] = useTransition();
  const joinable = friends.filter((f) => f.canJoin);
  const first = joinable[0];
  if (!first) return null;
  const name = userLabel(first.user);
  const others = joinable.length - 1;
  return (
    <p className="flex min-h-11 items-center gap-2 rounded-full bg-[#d9f0e9] py-1 pr-1 pl-4 text-sm text-[#12503d] dark:bg-[#0b3b33] dark:text-[#d9f0e9]">
      <span aria-hidden className="relative flex size-2 shrink-0">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#137c58] opacity-70 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2 rounded-full bg-[#137c58]" />
      </span>
      <span className="min-w-0 flex-1 truncate">
        <strong className="font-heading">{name}</strong> révise maintenant
        {others > 0 && ` (+${others})`}
      </span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            // On success the server redirects to Focus: there is no result to read.
            const res = await joinSession(first.sessionId);
            if (res && !res.ok) toast.error(res.error.message);
          })
        }
        aria-label={`Rejoindre ${name}`}
        className="min-h-9 shrink-0 rounded-full bg-[#137c58] px-4 font-heading text-sm font-bold text-white disabled:opacity-60"
      >
        {pending ? "…" : "Rejoindre"}
      </button>
    </p>
  );
}
