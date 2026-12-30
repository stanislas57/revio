import { cn } from "@/lib/utils";

/** The status of a subject, as on « Conseils Revio » (D-118, D-121): a Revio convention (exam soon, gap to the goal). */
export type SubjectStatus = "urgent" | "soon" | "ok";

const LOOK: Record<SubjectStatus, { label: string; className: string }> = {
  urgent: {
    label: "🔥 urgent",
    className: "bg-[#ffe0d6] text-[#9b3412] dark:bg-[#3a1a10] dark:text-[#ffb59c]",
  },
  soon: { label: "bientôt", className: "bg-white/85 text-[#12503d] dark:bg-black/30 dark:text-[#bfe3d7]" },
  ok: { label: "✓ ok", className: "bg-white/85 text-[#12503d] dark:bg-black/30 dark:text-[#bfe3d7]" },
};

export function StatusChip({ status, className }: { status: SubjectStatus; className?: string }) {
  const look = LOOK[status];
  return (
    <span
      data-status={status}
      className={cn(
        "inline-block rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap",
        look.className,
        className,
      )}
    >
      {look.label}
    </span>
  );
}
