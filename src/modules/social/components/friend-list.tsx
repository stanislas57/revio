import { Flame, Sparkles } from "lucide-react";
import type { Friend } from "../contracts";
import { userLabel } from "../domain/names";
import { BlockUserButton, RemoveFriendButton } from "./friend-buttons";
import { UserAvatar } from "./user-avatar";

export function FriendList({ friends }: { friends: Friend[] }) {
  const sorted = [...friends].sort((a, b) => userLabel(a.user).localeCompare(userLabel(b.user), "fr"));
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
      {sorted.map((f) => (
        <li
          key={f.friendshipId}
          className="flex items-center gap-3 [border-radius:24px_20px_26px_22px/22px_26px_20px_24px] border bg-card px-3.5 py-2.5"
        >
          <UserAvatar user={f.user} live={f.studyingNow} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium break-words">{userLabel(f.user)}</p>
            <p className="flex flex-wrap items-center gap-x-3 text-xs text-revio-text-readable">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="size-3 text-brand-text" aria-hidden /> {f.level.name}
              </span>
              <span className="inline-flex items-center gap-1">
                <Flame className="size-3 text-revio-streak-text" aria-hidden /> {f.streakDays} j
              </span>
              <span>{f.studyingNow ? "En révision" : "Pas en séance"}</span>
            </p>
          </div>
          <div className="flex shrink-0">
            <RemoveFriendButton friendshipId={f.friendshipId} name={userLabel(f.user)} />
            <BlockUserButton userId={f.user.id} name={userLabel(f.user)} />
          </div>
        </li>
      ))}
    </ul>
  );
}
