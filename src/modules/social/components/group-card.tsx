import type { CSSProperties, ReactNode } from "react";
import { Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMinutes } from "@/modules/focus/domain/format";
import type { StudyGroup } from "../contracts";
import { progressSegments } from "../domain/groups";
import { UserAvatar } from "./user-avatar";

/** One colour per member, the same in the bar and on the avatar ring. */
export const MEMBER_COLORS = [
  "#7b2ff7",
  "#2563eb",
  "#e0457b",
  "#0f9d58",
  "#e08a00",
  "#0891b2",
  "#a77bfa",
  "#c0157a",
];

/**
 * A study group with its shared weekly goal (D-82): coloured avatars, one segment of the bar per member (the bar fills
 * in when it appears), the share of the goal reached. The card lifts a little under the pointer; every movement stops
 * with reduced motion. `style` lets the list stagger the cards.
 */
export function GroupCard({
  group,
  children,
  className,
  style,
}: {
  group: StudyGroup;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const total = group.members.reduce((sum, m) => sum + m.minutes, 0);
  const parts = progressSegments(
    group.members.map((m) => m.minutes),
    group.goalMinutes,
  );
  const percent = group.goalMinutes > 0 ? Math.min(100, Math.floor((total / group.goalMinutes) * 100)) : 0;
  return (
    <section
      aria-label={`Groupe ${group.name}`}
      style={style}
      className={cn(
        "group/card relative flex flex-col gap-3 overflow-hidden [border-radius:34px_26px_36px_28px/28px_34px_26px_36px] border-[1.5px] border-revio-lilac-line bg-card p-5 text-left shadow-sm transition-[translate,box-shadow] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(123,47,247,0.16)] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -top-10 -right-8 size-32 rounded-full bg-[linear-gradient(135deg,#7b2ff7,#e0457b)] opacity-10 blur-xl transition-opacity duration-300 group-hover/card:opacity-20"
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className="grid size-11 shrink-0 place-items-center [border-radius:58%_42%_50%_50%/46%_56%_44%_54%] bg-[linear-gradient(135deg,#7b2ff7,#2563eb)] text-white"
          >
            <Users className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="font-heading text-lg leading-tight font-bold break-words">{group.name}</h3>
            <p className="text-[13px] text-revio-text-readable">
              {group.members.length} membre{group.members.length > 1 ? "s" : ""} · objectif commun de la
              semaine
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-1 font-heading text-sm font-bold tabular-nums">
          {percent} %
        </span>
      </div>

      <div aria-hidden className="relative flex h-3.5 gap-0.5 overflow-hidden rounded-full bg-muted">
        <span className="group-fill flex h-full w-full gap-0.5">
          {group.members.map((m, i) =>
            m.minutes > 0 ? (
              <span
                key={m.user.id}
                className="h-full first:rounded-l-full"
                style={{ width: `${parts[i]}%`, backgroundColor: MEMBER_COLORS[i % MEMBER_COLORS.length] }}
              />
            ) : null,
          )}
        </span>
      </div>
      <p className="relative text-[13px] text-revio-text-readable tabular-nums">
        {formatMinutes(total)} / {formatMinutes(group.goalMinutes)}
      </p>

      <ul aria-label="Membres" className="relative flex flex-wrap gap-2">
        {group.members.map((m, i) => (
          <li
            key={m.user.id}
            className="flex items-center gap-1.5 rounded-full bg-brand-soft py-1 pr-3 pl-1 text-xs font-semibold"
          >
            <UserAvatar
              user={m.user}
              className="size-7 [&>span:first-child]:text-[10px] [&>span:first-child]:ring-[2.5px]"
              ringColor={MEMBER_COLORS[i % MEMBER_COLORS.length]}
            />
            <span className="max-w-28 truncate">
              {m.isMe ? "Toi" : (m.user.username ?? m.user.displayName)}
            </span>
            <span className="text-revio-text-readable tabular-nums">{formatMinutes(m.minutes)}</span>
          </li>
        ))}
      </ul>
      {children && <div className="relative">{children}</div>}
    </section>
  );
}
