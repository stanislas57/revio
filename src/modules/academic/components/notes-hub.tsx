import Link from "next/link";
import { BookOpen, ListChecks } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NotesOverview } from "../server/overview";

type Tile = { href: string; Icon: LucideIcon; title: string; hint: string; tone: string; radius: string };

/** « Mes notes »: two tiles, the subjects and the tests, on every screen (D-74). */
export function NotesHub({ data }: { data: NotesOverview }) {
  const { dashboard } = data;
  const subjects = dashboard.activeSubjects.length;
  const next = dashboard.upcomingExams[0];
  const tiles: Tile[] = [
    {
      href: "/notes/matieres",
      Icon: BookOpen,
      title: "Matières et notes",
      hint: `${subjects} matière${subjects > 1 ? "s" : ""}`,
      tone: "bg-revio-lilac text-foreground",
      radius: "[border-radius:24px_18px_22px_20px/20px_24px_18px_22px]",
    },
    {
      href: "/notes/examens",
      Icon: ListChecks,
      title: "Examens à venir",
      hint: next
        ? next.inDays === 0
          ? "Aujourd'hui"
          : next.inDays === 1
            ? "Demain"
            : `Dans ${next.inDays} jours`
        : "Aucun",
      tone: "bg-[image:var(--revio-exam-gradient)] text-white",
      radius: "[border-radius:22px_20px_24px_18px/18px_22px_20px_24px]",
    },
  ];
  return (
    <ul aria-label="Mes notes" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
      {tiles.map(({ href, Icon, title, hint, tone, radius }) => (
        <li key={href}>
          <Link
            href={href}
            className={cn(
              "flex h-full min-h-[84px] flex-col justify-between gap-2 p-3.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              tone,
              radius,
            )}
          >
            <Icon className="size-5" aria-hidden />
            <span>
              <strong className="block font-heading text-[15px] leading-tight font-bold">{title}</strong>
              <span className="block text-xs opacity-90">{hint}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
