import Link from "next/link";
import { BookOpen, Clock, GitBranch, ListChecks, SlidersHorizontal, Target } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMinutes } from "../domain/format";
import type { NotesOverview } from "../server/overview";

type Tile = { href: string; Icon: LucideIcon; title: string; hint: string; tone: string; radius: string };

/** The phone's « Mes notes »: six tiles, one per screen (the web page shows them all at once instead). */
export function NotesHub({ data }: { data: NotesOverview }) {
  const { dashboard, scenarios, weeklyGoalMinutes } = data;
  const subjects = dashboard.activeSubjects.length;
  const priorities = dashboard.priorities.filter((p) => p.needsAttention).length;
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
      href: "/notes/priorites",
      Icon: Target,
      title: "À réviser en priorité",
      hint: `${priorities} matière${priorities > 1 ? "s" : ""}`,
      tone: "bg-revio-blush text-foreground",
      radius: "[border-radius:18px_24px_20px_22px/22px_18px_24px_20px]",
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
    {
      href: "/notes/simulateur",
      Icon: SlidersHorizontal,
      title: "Simulateur",
      hint: "Et si j'avais… ?",
      tone: "border-[1.5px] border-revio-lilac-line bg-card text-foreground",
      radius: "[border-radius:20px_22px_18px_24px/24px_20px_22px_18px]",
    },
    {
      href: "/notes/scenarios",
      Icon: GitBranch,
      title: "Scénarios",
      hint:
        scenarios.length === 0
          ? "Aucun enregistré"
          : `${scenarios.length} enregistré${scenarios.length > 1 ? "s" : ""}`,
      tone: "border-[1.5px] border-revio-lilac-line bg-card text-foreground",
      radius: "[border-radius:24px_18px_20px_22px/22px_24px_18px_20px]",
    },
    {
      href: "/notes/temps",
      Icon: Clock,
      title: "Répartir mon temps",
      hint: `${formatMinutes(weeklyGoalMinutes)} cette semaine`,
      tone: "bg-revio-deep text-white",
      radius: "[border-radius:18px_22px_24px_20px/20px_18px_22px_24px]",
    },
  ];
  return (
    <ul aria-label="Mes notes" className="grid grid-cols-2 gap-3">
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
