import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { formatMinutes } from "@/modules/focus/domain/format";
import type { StudyGroup } from "../contracts";
import { progressSegments } from "../domain/groups";
import { initials } from "../domain/names";

const COLORS = ["bg-primary", "bg-[#a77bfa]", "bg-[#c9b0f8]", "bg-revio-social-text"] as const;

/** A study group with its shared weekly goal, as in the design: one segment of the bar per member. */
export function GroupCard({ group, children }: { group: StudyGroup; children?: ReactNode }) {
  const total = group.members.reduce((sum, m) => sum + m.minutes, 0);
  const parts = progressSegments(
    group.members.map((m) => m.minutes),
    group.goalMinutes,
  );
  return (
    <section
      aria-label={`Groupe ${group.name}`}
      className="flex flex-col gap-3 [border-radius:34px_26px_36px_28px/28px_34px_26px_36px] bg-brand-soft p-5 text-left"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-heading text-lg font-bold break-words">{group.name}</h3>
        <span className="shrink-0 text-[13px] text-revio-text-readable tabular-nums">
          {formatMinutes(total)} / {formatMinutes(group.goalMinutes)}
        </span>
      </div>
      <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-background/60">
        {group.members.map((m, i) =>
          m.minutes > 0 ? (
            <span
              key={m.user.id}
              className={cn("h-full", COLORS[i % COLORS.length])}
              style={{ width: `${parts[i]}%` }}
            />
          ) : null,
        )}
      </div>
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex -space-x-2">
          {group.members.slice(0, 4).map((m) => (
            <span
              key={m.user.id}
              className={cn(
                "grid size-8 place-items-center rounded-full border-2 border-brand-soft text-[10px] font-bold",
                m.isMe ? "bg-primary text-primary-foreground" : "bg-background",
              )}
            >
              {initials(m.user)}
            </span>
          ))}
        </span>
        <span className="text-[13px] text-revio-text-readable">Objectif commun de la semaine</span>
      </div>
      {children}
    </section>
  );
}
