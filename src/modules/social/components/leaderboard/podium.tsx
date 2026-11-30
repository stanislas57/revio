import { Crown, Medal } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LeaderboardEntry } from "@/modules/gamification/contracts";
import { userLabel } from "../../domain/names";
import { rankLabel } from "../../domain/leaderboard";
import { UserAvatar } from "../user-avatar";

const nf = new Intl.NumberFormat("fr-FR");

/** Pedestal height by rank, so the podium reads at a glance. */
const PEDESTAL: Record<number, string> = { 1: "h-32", 2: "h-24", 3: "h-20" };
/** Visual order (second, first, third) while the DOM keeps reading order 1, 2, 3. */
const VISUAL_ORDER: Record<number, string> = { 1: "order-2", 2: "order-1", 3: "order-3" };
/** The pedestals: the design's gradient for the winner, Deep Violet, then lilac. Text colours checked for contrast. */
const STEP: Record<number, string> = {
  1: "bg-[image:var(--revio-exam-gradient)] text-white",
  2: "bg-revio-deep text-white",
  3: "bg-revio-lilac text-foreground",
};
const STEP_RADIUS: Record<number, string> = {
  1: "[border-radius:34px_30px_6px_6px/30px_34px_6px_6px]",
  2: "[border-radius:30px_26px_6px_6px/26px_30px_6px_6px]",
  3: "[border-radius:26px_30px_6px_6px/30px_26px_6px_6px]",
};

/** The three first. The list is in reading order; CSS puts the winner in the middle. Organic, colourful pedestals. */
export function Podium({ entries }: { entries: readonly LeaderboardEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <ol aria-label="Podium" className="flex items-end justify-center gap-2 sm:gap-5">
      {entries.slice(0, 3).map((e) => (
        <li
          key={e.user.id}
          className={cn(
            "flex min-w-0 flex-1 flex-col items-center gap-2 text-center sm:max-w-48",
            VISUAL_ORDER[e.rank],
          )}
        >
          {e.rank === 1 ? (
            <Crown className="size-8 fill-revio-lime text-revio-midnight" aria-hidden />
          ) : (
            <Medal className="size-6 text-revio-text-secondary" aria-hidden />
          )}
          <UserAvatar
            user={e.user}
            className={cn(
              e.rank === 1 ? "size-20 text-xl" : "size-16 text-lg",
              e.isMe && "rounded-full ring-4 ring-revio-social ring-offset-2 ring-offset-background",
            )}
          />
          <p className="w-full font-heading text-base font-bold break-words">
            {userLabel(e.user)}
            {e.isMe && <span className="block text-xs font-semibold text-revio-social-text">Toi</span>}
          </p>
          <div
            className={cn(
              "flex w-full flex-col items-center justify-center gap-0.5 font-heading",
              PEDESTAL[e.rank],
              STEP[e.rank],
              STEP_RADIUS[e.rank],
            )}
          >
            <span className="text-3xl font-extrabold">
              <span className="sr-only">Place </span>
              {rankLabel(e.rank)}
            </span>
            <span className="text-sm font-semibold tabular-nums">{nf.format(e.weeklyXp)} XP</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
