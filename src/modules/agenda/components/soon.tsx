import type { ReactNode } from "react";
import { ArrowLeft, CalendarSync, CheckCheck, Users } from "lucide-react";
import Link from "next/link";
import { MockBadge, SoonBadge } from "@/components/states/not-implemented";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Elements of the timetable design that have no data or server yet: shown as in the design, each marked « Bientôt » or
 * « Données d'exemple », every control off. Nothing here reads or writes anything. The backend is described in
 * docs/SOON-BACKEND.md; when it exists, the markup stays and the real data replaces the sample.
 */

/** The row under the week: ENT synchronisation, validation of classes, sessions with a buddy. */
export function AgendaSoonRow() {
  const items: { Icon: typeof CalendarSync; label: string }[] = [
    { Icon: CalendarSync, label: "Synchroniser mon ENT" },
    { Icon: CheckCheck, label: "Valider mes cours" },
    { Icon: Users, label: "Réviser avec un binôme" },
  ];
  return (
    <section aria-label="Bientôt dans l'emploi du temps" className="flex flex-wrap items-center gap-2.5">
      <SoonBadge />
      {items.map(({ Icon, label }) => (
        <Button
          key={label}
          type="button"
          variant="outline"
          disabled
          aria-label={`${label} (bientôt)`}
          className="pointer-events-none min-h-11 rounded-full px-4 text-[13px]"
        >
          <Icon aria-hidden /> {label}
        </Button>
      ))}
    </section>
  );
}

/** The fourth summary card: the buddy who joins at a time (sample). */
export function BuddyCardMock() {
  return (
    <div
      role="group"
      aria-label="Binôme (exemple, pas encore disponible)"
      className="flex items-center gap-4 [border-radius:42px_28px_36px_30px/30px_36px_28px_42px] border bg-card px-5 py-[18px]"
    >
      <span
        aria-hidden
        className="grid size-14 shrink-0 place-items-center [border-radius:55%_45%_52%_48%/48%_54%_46%_52%] border-[3px] border-primary bg-revio-lilac font-bold text-foreground"
      >
        SA
      </span>
      <div className="flex flex-col gap-1">
        <MockBadge />
        <strong className="font-heading text-lg leading-tight font-bold">Sarah te rejoint à 17:30</strong>
        <span className="text-[13px] text-revio-text-readable">Chimie · série à deux, 9 jours</span>
      </div>
    </div>
  );
}

/** « +30 XP chacun » on the free slots (sample): the XP of a planned session is not given by Revio yet. */
export function SlotXpChipMock() {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-label="+30 XP chacun (exemple, bientôt)"
        className="rounded-full bg-revio-lime px-2.5 py-0.5 text-xs font-bold text-revio-midnight"
      >
        +30 XP chacun
      </span>
      <MockBadge />
    </span>
  );
}

/** The cards of the day the design adds: a session with a buddy and a suggestion of Revio with XP (samples, off). */
export function DayCardsMock(): ReactNode {
  return (
    <section aria-label="Bientôt dans ta journée (exemples)" className="space-y-2.5">
      <div className="flex items-center gap-2">
        <MockBadge />
        <span className="text-xs text-revio-text-readable">Exemples de ce qui arrive</span>
      </div>
      <div
        role="group"
        aria-label="Révision avec un binôme (exemple)"
        className="flex items-center gap-3 [border-radius:26px_20px_28px_22px/22px_28px_20px_26px] bg-revio-deep px-4 py-3.5 text-white"
      >
        <div className="min-w-0 grow">
          <p className="text-[11px] text-revio-deep-text tabular-nums">17:30 – 19:00</p>
          <p className="font-heading text-[15px] font-bold">Révision avec Sarah</p>
          <p className="text-xs text-revio-deep-text">Chimie · série à deux, 9 jours</p>
        </div>
        <span aria-hidden className="flex -space-x-1">
          {["IN", "SA"].map((i) => (
            <span
              key={i}
              className="grid size-9 place-items-center rounded-full border-2 border-white bg-revio-lilac text-[11px] font-bold text-revio-midnight"
            >
              {i}
            </span>
          ))}
        </span>
      </div>
      <div
        role="group"
        aria-label="Suggestion de Revio (exemple)"
        className="flex items-center gap-3 [border-radius:26px_20px_28px_22px/22px_28px_20px_26px] border-2 border-dashed border-primary bg-card px-4 py-3.5"
      >
        <div className="min-w-0 grow">
          <p className="text-[11px] font-semibold text-brand-text">20:00 · suggéré par Revio</p>
          <p className="font-heading text-[15px] font-bold">Flashcards · DS de Maths</p>
          <p className="text-xs text-revio-text-readable">
            20 min{" "}
            <span className="ml-1 rounded-full bg-revio-lime px-2 py-0.5 font-bold text-revio-midnight">
              +30 XP
            </span>
          </p>
        </div>
        <Button
          type="button"
          disabled
          aria-label="Ajouter (bientôt)"
          className="pointer-events-none min-h-11 px-5"
        >
          Ajouter
        </Button>
      </div>
    </section>
  );
}

/** « Heures d'examen »: the design writes « sam. 8:00 – 10:00 »; an exam has only a day for now. */
export function ExamHoursNote({ className }: { className?: string }) {
  return (
    <p className={cn("flex flex-wrap items-center gap-2 text-xs text-revio-text-readable", className)}>
      <SoonBadge /> L&apos;heure de chaque contrôle (par exemple 8:00 – 10:00) sera ajoutée ici.
    </p>
  );
}

/** The round « retour » button of the day and month screens: back to the week (real navigation). */
export function BackToWeek({ date }: { date: string }) {
  return (
    <Link
      href={`?vue=semaine&date=${date}`}
      aria-label="Retour à la semaine"
      className="grid size-11 place-items-center rounded-full border bg-card text-foreground transition-colors outline-none hover:bg-brand-soft focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <ArrowLeft className="size-[18px]" aria-hidden />
    </Link>
  );
}
