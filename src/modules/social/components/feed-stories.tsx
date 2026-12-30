import Link from "next/link";
import { cn } from "@/lib/utils";
import type { PublicUser } from "@/lib/contracts";
import { initials, userLabel } from "../domain/names";

/**
 * The stories row at the top of the feed: « ＋ Ta séance » to start one, then the friends — those revising right now
 * first, with the gradient ring and « en séance ». Only what Social already shows (names, who is studying).
 */
export function FeedStories({ friends, liveIds }: { friends: PublicUser[]; liveIds: ReadonlySet<string> }) {
  const ordered = [...friends].sort((a, b) => Number(liveIds.has(b.id)) - Number(liveIds.has(a.id)));
  return (
    <ul aria-label="Stories de mes amis" className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
      <li className="flex w-16 shrink-0 flex-col items-center gap-1">
        <Link
          href="/focus"
          className="grid size-[58px] place-items-center rounded-full border-2 border-dashed border-primary text-2xl font-bold text-brand-text transition-transform outline-none hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none"
        >
          <span aria-hidden>+</span>
          <span className="sr-only">Lancer ta séance</span>
        </Link>
        <span aria-hidden className="text-[11px] font-semibold">
          Ta séance
        </span>
      </li>
      {ordered.map((f) => {
        const live = liveIds.has(f.id);
        return (
          <li key={f.id} className="flex w-16 shrink-0 flex-col items-center gap-1">
            <span
              aria-hidden
              className={cn(
                "rounded-full p-[3px]",
                live
                  ? "bg-[conic-gradient(#aef368,#bfe3d7,#a9e3d0,#137c58,#aef368)]"
                  : "bg-revio-lilac-line dark:bg-white/15",
              )}
            >
              <span className="block rounded-full bg-background p-[2px]">
                <span className="grid size-12 place-items-center rounded-full bg-primary font-heading text-xs font-black text-primary-foreground">
                  {initials(f)}
                </span>
              </span>
            </span>
            <span className="max-w-full truncate text-[11px] font-semibold">
              {userLabel(f)}
              {live && (
                <span className="block text-center text-[10px] font-bold text-revio-social-text">
                  en séance
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
