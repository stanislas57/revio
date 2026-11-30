import { cn } from "@/lib/utils";
import type { ExamReadiness } from "../domain/exam-readiness";
import { formatMinutes } from "../domain/format";

/**
 * « Prêt à 40 % » under an exam (D-60): a bar and the two figures behind it, so the percentage is never read as a level.
 * Without a subject or without advised time there is no percentage, and it says so.
 */
export function Readiness({
  value,
  onDark = false,
  className,
}: {
  value: ExamReadiness | undefined;
  onDark?: boolean;
  className?: string;
}) {
  if (!value) {
    return <span className={cn("block text-xs", className)}>Prêt à — (pas de temps conseillé)</span>;
  }
  return (
    <span className={cn("flex flex-col gap-1 text-xs", className)}>
      <span className="flex items-center gap-2">
        <span
          aria-hidden
          className={cn("h-1.5 grow overflow-hidden rounded-full", onDark ? "bg-white/25" : "bg-revio-band")}
        >
          <span
            className={cn("block h-full rounded-full", onDark ? "bg-revio-lime" : "bg-revio-deep")}
            style={{ width: `${value.percent}%` }}
          />
        </span>
        <span className="font-bold tabular-nums">Prêt à {value.percent} %</span>
      </span>
      <span>
        {formatMinutes(value.doneMinutes)} révisées sur {formatMinutes(value.targetMinutes)} conseillées
      </span>
    </span>
  );
}
